"""
Image DeepFake Detection Inference Service
Can be called via HTTP (Flask) or command line
"""
import sys
import os
import json
import argparse
from pathlib import Path
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
import torchvision.transforms as transforms
import numpy as np
import cv2

# Add parent directory to path to import model
sys.path.insert(0, str(Path(__file__).parent.parent / "DeepFake Models" / "image_detection" / "DeepFake"))
from model import create_model
import config as model_config

class ImageDeepFakeDetector:
    def __init__(self, model_path=None, device=None):
        """Initialize the image deepfake detector"""
        self.device = device or ('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {self.device}")
        
        # Default model path
        if model_path is None:
            model_path = Path(__file__).parent.parent / "DeepFake Models" / "image_detection" / "DeepFake" / "best_deepfake_model.pth"
        
        self.model_path = Path(model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model not found: {self.model_path}")
        
        # Load model
        self.model = self._load_model()
        
        # Image transforms (same as validation)
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
    
    def _load_model(self):
        """Load the trained model"""
        print(f"Loading model from: {self.model_path}")
        checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)
        
        # Create model with same architecture
        model = create_model(
            num_classes=model_config.NUM_CLASSES,
            dropout_rate=model_config.DROPOUT_RATE,
            device=self.device
        )
        
        # Load state dict (handle DataParallel wrapper and different checkpoint formats)
        state_dict = checkpoint.get('model_state_dict', checkpoint.get('state_dict', checkpoint))
        
        # If state_dict is the whole checkpoint, try to extract it
        if not isinstance(state_dict, dict) or 'epoch' in state_dict:
            # Try to find model weights in checkpoint
            if 'model_state_dict' in checkpoint:
                state_dict = checkpoint['model_state_dict']
            elif 'state_dict' in checkpoint:
                state_dict = checkpoint['state_dict']
            else:
                # Assume the checkpoint itself is the state dict
                state_dict = {k: v for k, v in checkpoint.items() if not k.startswith('epoch') and not k.startswith('optimizer') and not k.startswith('loss') and not k.startswith('acc')}
        
        # Handle DataParallel wrapper
        if any(k.startswith('module.') for k in state_dict.keys()):
            from collections import OrderedDict
            new_state_dict = OrderedDict()
            for k, v in state_dict.items():
                name = k[7:] if k.startswith('module.') else k
                new_state_dict[name] = v
            state_dict = new_state_dict
        
        # Load weights (with strict=False to handle minor mismatches)
        try:
            model.load_state_dict(state_dict, strict=True)
        except Exception as e:
            print(f"Warning: Could not load state dict strictly: {e}")
            print("Attempting partial load...")
            model.load_state_dict(state_dict, strict=False)
        model.eval()
        
        print(f"Model loaded successfully (epoch {checkpoint.get('epoch', 'unknown')})")
        return model
    
    def predict(self, image_path):
        """
        Predict if an image is real or fake
        
        Args:
            image_path: Path to image file
            
        Returns:
            Dictionary with prediction results
        """
        try:
            # Load and preprocess image
            image = Image.open(image_path).convert('RGB')
            image_tensor = self.transform(image).unsqueeze(0).to(self.device)
            
            # Run inference
            with torch.no_grad():
                outputs = self.model(image_tensor)
                probabilities = torch.softmax(outputs, dim=1)
                probs = probabilities[0].cpu().numpy()
                
                # Get probabilities
                prob_real = float(probs[0])
                prob_fake = float(probs[1])
                confidence = float(np.max(probs))
                
                # Prediction logic: If probability of REAL < 75%, label as deepfake
                # If probability_real < 0.75 → FAKE
                # Otherwise (probability_real >= 0.75) → REAL
                is_fake = prob_real < 0.75
                prediction = 1 if is_fake else 0
            
            result = {
                'prediction': 'FAKE' if is_fake else 'REAL',
                'isDeepFake': bool(is_fake),
                'confidence': confidence,
                'probability_real': prob_real,
                'probability_fake': prob_fake,
                'riskLevel': 'High' if confidence < 0.75 else 'Medium' if confidence < 0.85 else 'Low',
                'analysisDetails': {
                    'facialAnalysis': {
                        'authenticity': 'Authentic' if prediction == 0 else 'Suspicious',
                        'confidence': confidence,
                        'quality': 'High' if confidence > 0.8 else 'Medium' if confidence > 0.6 else 'Low'
                    },
                    'metadataAnalysis': {
                        'fileSize': os.path.getsize(image_path),
                        'dimensions': f"{image.size[0]}x{image.size[1]}"
                    }
                },
                'recommendations': self._get_recommendations(1 if is_fake else 0, confidence),
                'timestamp': str(torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU')
            }
            
            return result
            
        except Exception as e:
            return {
                'error': str(e),
                'prediction': 'ERROR',
                'isDeepFake': False,
                'confidence': 0.0
            }
    
    def _get_recommendations(self, prediction, confidence):
        """Get recommendations based on prediction"""
        if prediction == 1:  # FAKE
            return [
                'This image shows signs of manipulation',
                'Verify the source of this image',
                'Cross-reference with original sources if available',
                'Consider additional verification methods'
            ]
        else:  # REAL
            if confidence < 0.7:
                return [
                    'Image appears authentic but confidence is moderate',
                    'Consider additional verification for critical use cases'
                ]
            else:
                return [
                    'Image appears to be authentic',
                    'High confidence in authenticity assessment'
                ]
    
    def generate_gradcam(self, image_path, output_path=None, target_class=None):
        """
        Generate Grad-CAM visualization for the image
        
        Args:
            image_path: Path to input image
            output_path: Path to save Grad-CAM visualization (optional)
            target_class: Class to generate Grad-CAM for (0=real, 1=fake). If None, uses predicted class.
            
        Returns:
            Path to saved Grad-CAM image or base64 encoded image
        """
        try:
            # Load and preprocess image
            original_image = Image.open(image_path).convert('RGB')
            image_tensor = self.transform(original_image).unsqueeze(0).to(self.device)
            image_tensor.requires_grad = True
            
            # Get prediction first
            with torch.no_grad():
                outputs = self.model(image_tensor)
                probabilities = torch.softmax(outputs, dim=1)
                probs = probabilities[0].cpu().numpy()
                prediction = int(np.argmax(probs))
            
            # Use target_class if provided, otherwise use predicted class
            if target_class is None:
                target_class = prediction
            
            # Get the target layer (EfficientNet features - last conv layer)
            # The model has effnet_features which is a Sequential of EfficientNet blocks
            target_layer = None
            if hasattr(self.model, 'module'):  # DataParallel wrapper
                model = self.model.module
            else:
                model = self.model
            
            # Find the last convolutional layer in EfficientNet features
            # EfficientNet features is a Sequential, we need to find the last Conv2d
            effnet_features = model.effnet_features
            
            # Recursively find the last Conv2d layer
            def find_last_conv2d(module):
                last_conv = None
                for child in module.children():
                    if isinstance(child, nn.Conv2d):
                        last_conv = child
                    else:
                        found = find_last_conv2d(child)
                        if found is not None:
                            last_conv = found
                return last_conv
            
            target_layer = find_last_conv2d(effnet_features)
            
            if target_layer is None:
                # Fallback: use the last block of effnet_features
                target_layer = list(effnet_features.children())[-1]
            
            # Register hook to capture gradients and activations
            gradients = []
            activations = []
            
            def backward_hook(module, grad_input, grad_output):
                gradients.append(grad_output[0])
            
            def forward_hook(module, input, output):
                activations.append(output)
            
            handle_backward = target_layer.register_full_backward_hook(backward_hook)
            handle_forward = target_layer.register_forward_hook(forward_hook)
            
            # Forward pass
            outputs = self.model(image_tensor)
            
            # Backward pass
            self.model.zero_grad()
            target_score = outputs[0, target_class]
            target_score.backward()
            
            # Get gradients and activations
            grads = gradients[0]
            acts = activations[0]
            
            # Remove hooks
            handle_backward.remove()
            handle_forward.remove()
            
            # Calculate weights (global average pooling of gradients)
            weights = torch.mean(grads, dim=(2, 3), keepdim=True)
            
            # Generate Grad-CAM
            gradcam = torch.sum(weights * acts, dim=1, keepdim=True)
            gradcam = F.relu(gradcam)
            
            # Detach from computation graph and convert to numpy
            gradcam = gradcam.squeeze().cpu().detach().numpy()
            gradcam = (gradcam - gradcam.min()) / (gradcam.max() - gradcam.min() + 1e-8)
            
            # Resize to original image size
            original_size = original_image.size
            gradcam_resized = cv2.resize(gradcam, original_size, interpolation=cv2.INTER_LINEAR)
            
            # Convert to heatmap
            gradcam_heatmap = cv2.applyColorMap(
                np.uint8(255 * gradcam_resized), 
                cv2.COLORMAP_JET
            )
            gradcam_heatmap = cv2.cvtColor(gradcam_heatmap, cv2.COLOR_BGR2RGB)
            
            # Overlay on original image
            original_array = np.array(original_image)
            gradcam_overlay = (0.4 * original_array + 0.6 * gradcam_heatmap).astype(np.uint8)
            
            # Save or return
            if output_path:
                result_image = Image.fromarray(gradcam_overlay)
                result_image.save(output_path)
                return output_path
            else:
                # Return as base64 for API response
                import base64
                from io import BytesIO
                buffer = BytesIO()
                result_image = Image.fromarray(gradcam_overlay)
                result_image.save(buffer, format='PNG')
                img_str = base64.b64encode(buffer.getvalue()).decode()
                return img_str
                
        except Exception as e:
            import traceback
            error_msg = f"Grad-CAM generation failed: {str(e)}\n{traceback.format_exc()}"
            print(error_msg, file=sys.stderr)
            raise Exception(error_msg)


def main():
    """Command line interface"""
    parser = argparse.ArgumentParser(description='Image DeepFake Detection')
    parser.add_argument('--image', type=str, required=True, help='Path to image file')
    parser.add_argument('--model', type=str, default=None, help='Path to model checkpoint')
    parser.add_argument('--output', type=str, default=None, help='Output JSON file path')
    parser.add_argument('--gradcam', action='store_true', help='Generate Grad-CAM visualization')
    parser.add_argument('--gradcam-output', type=str, default=None, help='Path to save Grad-CAM image')
    parser.add_argument('--target-class', type=int, default=None, help='Target class for Grad-CAM (0=real, 1=fake)')
    
    try:
        args = parser.parse_args()
        
        # Initialize detector
        detector = ImageDeepFakeDetector(model_path=args.model)
        
        # Run prediction
        result = detector.predict(args.image)
        
        # Generate Grad-CAM if requested
        if args.gradcam:
            try:
                gradcam_path = args.gradcam_output or args.image.replace('.', '_gradcam.')
                gradcam_result = detector.generate_gradcam(
                    args.image, 
                    gradcam_path,
                    target_class=args.target_class
                )
                result['gradcam_path'] = gradcam_result
                result['gradcam_generated'] = True
            except Exception as e:
                result['gradcam_error'] = str(e)
                result['gradcam_generated'] = False
        
        # Always write output file if specified, even on error
        if args.output:
            with open(args.output, 'w') as f:
                json.dump(result, f, indent=2)
            print(f"Results saved to: {args.output}")
        else:
            print(json.dumps(result, indent=2))
        
        # Return error code if there was an error in prediction
        if 'error' in result:
            print(f"ERROR: {result['error']}", file=sys.stderr)
            return 1
        
        return 0 if result.get('prediction') == 'REAL' else 1
    except Exception as e:
        error_result = {
            'error': str(e),
            'prediction': 'ERROR',
            'isDeepFake': False,
            'confidence': 0.0
        }
        # Try to get output path from args if available
        try:
            if 'args' in locals() and args.output:
                with open(args.output, 'w') as f:
                    json.dump(error_result, f, indent=2)
        except:
            pass
        print(f"FATAL ERROR: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc(file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())

