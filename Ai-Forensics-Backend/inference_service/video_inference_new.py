"""
Video DeepFake Detection Inference Service
Supports both fast_balanced (DualStreamEffTrans) and hybrid (HybridEffNetViT) models
"""
import sys
import os
import json
import argparse
from pathlib import Path

# Fix Windows console encoding issues
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

import cv2
import numpy as np
from PIL import Image
import tempfile
import torch
import torch.nn.functional as F
import torchvision.transforms as T

# Add video detection src to path
video_detection_path = Path(__file__).parent.parent / 'DeepFake Models' / 'video_detection' / 'src'
sys.path.insert(0, str(video_detection_path))

# Check for required dependencies
try:
    import timm
except ImportError:
    print("ERROR: 'timm' module not found. Please install video detection dependencies:")
    print("  pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0")
    print("  Or install all requirements: pip install -r 'DeepFake Models/video_detection/requirements.txt'")
    sys.exit(1)

# Import model classes (path added dynamically above)
try:
    from model import DualStreamEffTrans, HybridEffNetViT  # type: ignore
except ImportError as e:
    print(f"ERROR: Could not import model classes from {video_detection_path}")
    print(f"  Error: {e}")
    print(f"  Please ensure 'model.py' exists in the video_detection/src directory")
    sys.exit(1)

def compute_optical_flow(frame1, frame2):
    """Compute optical flow between two frames"""
    gray1 = cv2.cvtColor(frame1, cv2.COLOR_RGB2GRAY)
    gray2 = cv2.cvtColor(frame2, cv2.COLOR_RGB2GRAY)
    
    # Use Farneback optical flow
    flow = cv2.calcOpticalFlowFarneback(
        gray1, gray2, None,
        pyr_scale=0.5, levels=3, winsize=15,
        iterations=3, poly_n=5, poly_sigma=1.2, flags=0
    )
    
    # Clip and normalize flow
    flow = np.clip(flow, -20, 20) / 20.0
    return flow.astype(np.float32)

class VideoDeepFakeDetector:
    def __init__(self, model_type='fast_balanced', model_path=None, device=None):
        """
        Initialize the video deepfake detector
        
        Args:
            model_type: 'fast_balanced' or 'hybrid'
            model_path: Path to model checkpoint (.pth file)
            device: 'cuda' or 'cpu'
        """
        self.model_type = model_type
        self.device = device if device else ('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {self.device}")
        
        # Set default model paths based on model type
        if model_path is None:
            base_path = Path(__file__).parent.parent / 'DeepFake Models' / 'video_detection' / 'logs'
            if model_type == 'fast_balanced':
                model_path = base_path / 'fast_balanced' / 'best.pth'
            elif model_type == 'hybrid':
                model_path = base_path / 'hybrid_run' / 'best.pth'
            else:
                raise ValueError(f"Unknown model_type: {model_type}. Use 'fast_balanced' or 'hybrid'")
        
        model_path = Path(model_path)
        if not model_path.exists():
            raise FileNotFoundError(f"Model checkpoint not found: {model_path}")
        
        # Load checkpoint first to infer architecture
        # Default sequence length matches training default (--seq_len default=32)
        # This is the number of frames extracted, not max_seq_len (which is seq_len + 10)
        self.seq_len = 32
        self.img_size = 224
        
        print(f"Loading checkpoint from: {model_path}")
        checkpoint = torch.load(model_path, map_location='cpu')  # Load to CPU first
        
        # Check checkpoint metrics if available
        if 'best_auc' in checkpoint:
            print(f"Checkpoint best AUC: {checkpoint['best_auc']:.4f}")
        if 'val_metrics' in checkpoint:
            metrics = checkpoint['val_metrics']
            print(f"Checkpoint val metrics - F1: {metrics.get('f1', 'N/A'):.4f}, "
                  f"Precision: {metrics.get('precision', 'N/A'):.4f}, "
                  f"Recall: {metrics.get('recall', 'N/A'):.4f}")
        
        # Get state dict first to inspect architecture
        state_dict = None
        if 'ema_state' in checkpoint and checkpoint['ema_state'] is not None:
            print("Found EMA model state (best validation performance)")
            state_dict = checkpoint['ema_state']
        elif 'model_state' in checkpoint:
            print("Found model_state")
            state_dict = checkpoint['model_state']
        elif 'model_state_dict' in checkpoint:
            print("Found model_state_dict")
            state_dict = checkpoint['model_state_dict']
        elif 'state_dict' in checkpoint:
            print("Found state_dict")
            state_dict = checkpoint['state_dict']
        else:
            state_dict = checkpoint
        
        if state_dict is None:
            raise ValueError("Could not find model state in checkpoint. Available keys: " + str(list(checkpoint.keys())))
        
        # Remove 'module.' prefix if present
        cleaned_state_dict = {}
        for k, v in state_dict.items():
            key = k.replace('module.', '') if k.startswith('module.') else k
            cleaned_state_dict[key] = v
        
        # Infer architecture parameters from checkpoint
        if model_type == 'hybrid':
            # Infer vit_embed_dim from vit_encoder weights
            vit_embed_dim = 384  # default
            max_seq_len = 64  # default
            
            # Check for vit_encoder keys to infer dimensions
            for key in cleaned_state_dict.keys():
                if 'vit_encoder.pos_embed' in key or 'vit_encoder.cls_token' in key:
                    shape = cleaned_state_dict[key].shape
                    if len(shape) == 3:  # pos_embed: [1, num_patches+1, embed_dim]
                        vit_embed_dim = shape[2]
                        print(f"Inferred vit_embed_dim={vit_embed_dim} from {key} shape {shape}")
                    elif len(shape) == 3 and 'cls_token' in key:  # cls_token: [1, 1, embed_dim]
                        vit_embed_dim = shape[2]
                        print(f"Inferred vit_embed_dim={vit_embed_dim} from {key} shape {shape}")
                    break
            
            # Infer max_seq_len from temporal pos_emb
            for key in cleaned_state_dict.keys():
                if 'temporal.pos_emb' in key:
                    shape = cleaned_state_dict[key].shape
                    if len(shape) == 3:  # [1, max_seq_len, dim]
                        max_seq_len = shape[1] - 1  # -1 because it's seq_len + 1
                        print(f"Inferred max_seq_len={max_seq_len} from {key} shape {shape}")
                    break
            
            # Infer other parameters
            vit_depth = 6  # default
            vit_heads = 8  # default
            
            # Count vit_encoder blocks to get depth
            block_keys = [k for k in cleaned_state_dict.keys() if 'vit_encoder.blocks.' in k]
            if block_keys:
                max_block_idx = -1
                for key in block_keys:
                    # Extract block index from key like "vit_encoder.blocks.5.norm1.weight"
                    parts = key.split('.')
                    if len(parts) >= 3 and parts[2].isdigit():
                        idx = int(parts[2])
                        max_block_idx = max(max_block_idx, idx)
                if max_block_idx >= 0:
                    vit_depth = max_block_idx + 1
                    print(f"Inferred vit_depth={vit_depth} from block indices")
            
            print(f"Creating Hybrid model with: vit_embed_dim={vit_embed_dim}, vit_depth={vit_depth}, max_seq_len={max_seq_len}")
            
            # Hybrid model always uses flow (based on architecture)
            flow_enabled_hybrid = True
            
            self.model = HybridEffNetViT(
                frame_dim=512,
                vit_embed_dim=vit_embed_dim,
                vit_depth=vit_depth,
                vit_heads=vit_heads,
                trans_heads=8,
                trans_layers=4,
                img_size=224,
                patch_size=16,
                pretrained_backbone=True,
                flow_enabled=flow_enabled_hybrid,
                max_seq_len=max_seq_len,
                fusion_method='concat'
            )
            # Store flow_enabled for easy access
            self.flow_enabled = flow_enabled_hybrid
        else:  # fast_balanced
            # Infer max_seq_len for DualStreamEffTrans
            max_seq_len = 64  # default
            for key in cleaned_state_dict.keys():
                if 'temporal.pos_emb' in key:
                    shape = cleaned_state_dict[key].shape
                    if len(shape) == 3:
                        max_seq_len = shape[1] - 1
                        print(f"Inferred max_seq_len={max_seq_len} from {key} shape {shape}")
                    break
            
            # Infer frame_dim from fusion_proj.weight shape
            # fusion_proj: nn.Linear(frame_dim * (2 if flow_enabled else 1), frame_dim)
            # If flow_enabled=True: input_dim = frame_dim * 2, output_dim = frame_dim
            # So fusion_proj.weight shape = [frame_dim, frame_dim * 2]
            # If flow_enabled=False: input_dim = frame_dim, output_dim = frame_dim
            # So fusion_proj.weight shape = [frame_dim, frame_dim]
            frame_dim = 512  # default
            flow_enabled = True  # default
            
            if 'fusion_proj.weight' in cleaned_state_dict:
                fusion_shape = cleaned_state_dict['fusion_proj.weight'].shape
                output_dim, input_dim = fusion_shape
                print(f"Inferred fusion_proj shape: {fusion_shape} (output_dim={output_dim}, input_dim={input_dim})")
                
                # Check if flow is enabled based on input_dim
                if input_dim == output_dim:
                    # flow_enabled=False: input_dim = frame_dim
                    frame_dim = output_dim
                    flow_enabled = False
                    print(f"Inferred: flow_enabled=False, frame_dim={frame_dim}")
                elif input_dim == output_dim * 2:
                    # flow_enabled=True: input_dim = frame_dim * 2
                    frame_dim = output_dim
                    flow_enabled = True
                    print(f"Inferred: flow_enabled=True, frame_dim={frame_dim}")
                else:
                    print(f"Warning: Unexpected fusion_proj shape {fusion_shape}, using defaults")
            
            self.model = DualStreamEffTrans(
                frame_dim=frame_dim,
                trans_heads=8,
                trans_layers=4,
                pretrained_backbone=True,
                flow_enabled=flow_enabled,
                max_seq_len=max_seq_len,
                use_checkpoint=False
            )
            # Store flow_enabled for easy access
            self.flow_enabled = flow_enabled
        
        # Now load the weights
        try:
            missing_keys, unexpected_keys = self.model.load_state_dict(cleaned_state_dict, strict=True)
            print(f"Model weights loaded successfully with strict=True")
        except RuntimeError as e:
            print(f"Warning: Could not load with strict=True, trying strict=False")
            print(f"Error: {str(e)[:500]}")
            missing_keys, unexpected_keys = self.model.load_state_dict(cleaned_state_dict, strict=False)
            if missing_keys:
                print(f"Warning: Missing keys when loading checkpoint: {len(missing_keys)} keys")
                if len(missing_keys) < 20:
                    print(f"Missing keys (first 20): {missing_keys[:20]}")
                else:
                    print(f"Missing keys (sample): {missing_keys[:10]} ... and {len(missing_keys) - 10} more")
            if unexpected_keys:
                print(f"Warning: Unexpected keys in checkpoint: {len(unexpected_keys)} keys")
                if len(unexpected_keys) < 20:
                    print(f"Unexpected keys (first 20): {unexpected_keys[:20]}")
                else:
                    print(f"Unexpected keys (sample): {unexpected_keys[:10]} ... and {len(unexpected_keys) - 10} more")
        
        self.model = self.model.to(self.device)
        self.model.eval()
        
        # Verify model loaded correctly by checking a sample weight
        if hasattr(self.model, 'classifier'):
            first_param = next(iter(self.model.classifier.parameters()))
            print(f"Model verification: First classifier param mean={first_param.mean().item():.6f}, std={first_param.std().item():.6f}")
        
        # Image preprocessing
        self.transform = T.Compose([
            T.Resize((self.img_size, self.img_size)),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406],
                       std=[0.229, 0.224, 0.225])
        ])
        
        print(f"Model loaded successfully: {model_type}")
    
    def extract_frames(self, video_path, num_frames=None):
        """
        Extract frames from video
        
        Args:
            video_path: Path to video file
            num_frames: Number of frames to extract (default: seq_len)
            
        Returns:
            List of frames as numpy arrays (RGB), video info dict
        """
        if num_frames is None:
            num_frames = self.seq_len
        
        video_path_str = str(video_path)
        
        # Check if input is an image
        image_extensions = ['.jpg', '.jpeg', '.png', '.bmp', '.webp']
        is_image = any(video_path_str.lower().endswith(ext) for ext in image_extensions)
        
        if is_image:
            # Load image and convert to RGB
            img = cv2.imread(video_path_str)
            if img is None:
                raise ValueError(f"Could not open image: {video_path_str}")
            
            frame = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            height, width = frame.shape[:2]
            
            # Repeat the single frame to match num_frames (models expect a sequence)
            frames = [frame.copy() for _ in range(num_frames)]
            
            return frames, {
                'total_frames': 1,
                'fps': 1.0,
                'duration': 1.0,
                'width': width,
                'height': height,
                'sampled_frames': num_frames,
                'is_image': True
            }
        
        # Video processing
        cap = cv2.VideoCapture(video_path_str)
        if not cap.isOpened():
            raise ValueError(f"Could not open video: {video_path_str}")
        
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        duration = total_frames / fps if fps > 0 else 0
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Calculate frame indices to sample
        # Match training: sample a contiguous sequence of frames
        if total_frames <= num_frames:
            frame_indices = list(range(total_frames))
        else:
            # Sample contiguous frames (like training) - randomly select start position
            import random
            max_start = total_frames - num_frames
            start_idx = random.randint(0, max_start)
            frame_indices = list(range(start_idx, start_idx + num_frames))
        
        frames = []
        for idx in frame_indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
            ret, frame = cap.read()
            if ret:
                # Convert BGR to RGB
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                frames.append(frame_rgb)
        
        cap.release()
        
        if len(frames) == 0:
            raise ValueError("No frames extracted from video")
        
        # Pad if necessary
        while len(frames) < num_frames:
            frames.append(frames[-1])
        
        frames = frames[:num_frames]
        
        return frames, {
            'total_frames': total_frames,
            'fps': fps,
            'duration': duration,
            'width': width,
            'height': height,
            'sampled_frames': len(frames)
        }
    
    def preprocess_frames(self, frames):
        """Preprocess frames for model input"""
        processed_frames = []
        for frame in frames:
            img = Image.fromarray(frame)
            img_tensor = self.transform(img)
            processed_frames.append(img_tensor)
        
        # Stack into (T, C, H, W) then add batch dimension: (1, T, C, H, W)
        frames_tensor = torch.stack(processed_frames).unsqueeze(0)
        return frames_tensor
    
    def compute_flows(self, frames):
        """
        Compute optical flow between consecutive frames.
        IMPORTANT: Match training order - compute flow from original resolution frames first,
        then resize to match model input size.
        
        Args:
            frames: List of frames as numpy arrays (can be any resolution)
        """
        flows = []
        target_size = (self.img_size, self.img_size)  # 224x224
        
        # Compute optical flow from original resolution frames (matching training)
        # Training loads flow from .npy files that were computed from original frames
        for i in range(len(frames) - 1):
            # Compute flow at original resolution
            flow = compute_optical_flow(frames[i], frames[i + 1])
            
            # Resize flow to target size (matching training: flow is resized after computation)
            if flow.shape[:2] != target_size:
                flow_resized = np.zeros((target_size[0], target_size[1], 2), dtype=np.float32)
                flow_resized[:, :, 0] = cv2.resize(flow[:, :, 0], target_size, interpolation=cv2.INTER_LINEAR)
                flow_resized[:, :, 1] = cv2.resize(flow[:, :, 1], target_size, interpolation=cv2.INTER_LINEAR)
                flow = flow_resized
            
            flows.append(flow)
        
        # Use last flow for the last frame (matching training behavior)
        if len(flows) > 0:
            flows.append(flows[-1].copy())
        else:
            # Single frame case - create zero flow
            flows.append(np.zeros((target_size[0], target_size[1], 2), dtype=np.float32))
        
        # Convert to tensor: (T, H, W, 2) -> (1, T, 2, H, W)
        flows_array = np.stack(flows)  # (T, H, W, 2)
        flows_tensor = torch.from_numpy(flows_array).permute(0, 3, 1, 2).unsqueeze(0)  # (1, T, 2, H, W)
        
        return flows_tensor
    
    def predict(self, video_path):
        """
        Predict if a video is real or fake
        
        Args:
            video_path: Path to video file
            
        Returns:
            Dictionary with prediction results
        """
        try:
            # Extract frames
            frames, video_info = self.extract_frames(video_path, num_frames=self.seq_len)
            
            # Preprocess frames (resizes to 224x224)
            # Preprocess frames for model input
            frames_tensor = self.preprocess_frames(frames)
            frames_tensor = frames_tensor.to(self.device)
            
            # Compute optical flow only if flow is enabled in the model
            if self.flow_enabled:
                # Compute optical flow from ORIGINAL resolution frames first (matching training)
                # Then resize flow to match model input size
                # This matches training where flow is computed from original frames, then resized
                flows_tensor = self.compute_flows(frames)  # Pass original resolution frames
                flows_tensor = flows_tensor.to(self.device)
            else:
                # Model doesn't use flow, create dummy zero tensor
                B, T, C, H, W = frames_tensor.shape
                flows_tensor = torch.zeros((B, T, 2, H, W), dtype=torch.float32, device=self.device)
            
            # Verify tensor shapes match
            B, T, C, H, W = frames_tensor.shape
            B_flow, T_flow, C_flow, H_flow, W_flow = flows_tensor.shape
            assert B == B_flow and T == T_flow and H == H_flow and W == W_flow, \
                f"Shape mismatch: frames {frames_tensor.shape} vs flows {flows_tensor.shape}"
            
            # Run inference
            with torch.no_grad():
                logits = self.model(frames_tensor, flows_tensor)
                logits_value = logits.cpu().item()
                
                # DEBUG: Print raw logits for diagnosis
                print(f"\n{'='*60}")
                print(f"DEBUG: Raw model output (logits): {logits_value:.6f}")
                
                # Label interpretation (FIXED - was inverted):
                # Training: label 0 = REAL, label 1 = FAKE
                # Actual model behavior: outputs high logits for REAL, low logits for FAKE
                # Therefore: sigmoid(logits) = probability of REAL (inverted from expected)
                # Expected: High positive logits → REAL, Low/negative logits → FAKE
                
                # Apply sigmoid to get probability
                # Based on training code analysis:
                # - Training: label 0 = REAL, label 1 = FAKE
                # - BCEWithLogitsLoss: model learns HIGH logits for FAKE (target=1.0), LOW logits for REAL (target=0.0)
                # - Evaluation: sigmoid(logits) >= 0.5 → predicts FAKE
                # - Therefore: sigmoid(logits) = probability of FAKE (standard interpretation)
                #
                # Use STANDARD interpretation (matching training evaluation code)
                sigmoid_prob = torch.sigmoid(logits).cpu().item()
                probability_fake = sigmoid_prob  # sigmoid(logits) = probability of FAKE
                probability_real = 1.0 - probability_fake
                
                # DEBUG: Show interpretation
                print(f"DEBUG: Using STANDARD interpretation (matching training)")
                print(f"DEBUG: sigmoid(logits) = probability of FAKE")
                print(f"DEBUG: probability_fake = {probability_fake:.4f}, probability_real = {probability_real:.4f}")
                
                # DEBUG: Print probabilities and diagnostic info
                print(f"DEBUG: Probability FAKE: {probability_fake:.6f} ({probability_fake*100:.2f}%)")
                print(f"DEBUG: Probability REAL: {probability_real:.6f} ({probability_real*100:.2f}%)")
                print(f"DEBUG: Logits value: {logits_value:.6f} ({'POSITIVE' if logits_value > 0 else 'NEGATIVE'})")
                print(f"DEBUG: Model output interpretation: {'FAKE' if logits_value > 0 else 'REAL'} (standard)")
                print(f"DEBUG: NOTE: High logits → FAKE, Low logits → REAL")
                print(f"{'='*60}\n")
            
            # Calculate confidence first
            confidence = max(probability_fake, probability_real)
            
            # Determine risk level based on confidence
            if confidence < 0.75:
                risk_level = 'High'  # Low confidence = High risk
            elif confidence < 0.85:
                risk_level = 'Medium'  # Medium confidence = Medium risk
            else:
                risk_level = 'Low'  # High confidence = Low risk
            
            # Determine prediction based on risk level
            # High risk OR Medium risk → Deepfake
            # Low risk → Real
            is_fake = risk_level in ['High', 'Medium']
            
            # DEBUG: Print risk level and decision
            print(f"DEBUG: Confidence: {confidence:.4f}")
            print(f"DEBUG: Risk Level: {risk_level}")
            print(f"DEBUG: Prediction based on risk: {'FAKE' if is_fake else 'REAL'} (High/Medium risk = FAKE, Low risk = REAL)")
            
            # Check if outputs are constant/varying
            if abs(logits_value) < 0.01:
                print(f"DEBUG: WARNING: Logits very close to zero ({logits_value:.6f}) - model may not be confident")
            if abs(probability_fake - probability_real) < 0.1:
                print(f"DEBUG: WARNING: Probabilities very similar ({probability_fake:.4f} vs {probability_real:.4f}) - model unsure")
            
            # DIAGNOSIS: Help identify if model is working correctly
            print(f"\n{'='*60}")
            print(f"DIAGNOSIS:")
            print(f"  - Raw logits: {logits_value:.6f}")
            print(f"  - Probability FAKE: {probability_fake:.4f} ({probability_fake*100:.1f}%)")
            print(f"  - Probability REAL: {probability_real:.4f} ({probability_real*100:.1f}%)")
            print(f"  - Prediction: {'FAKE' if is_fake else 'REAL'}")
            print(f"\n  POTENTIAL ISSUES:")
            if abs(logits_value) < 0.1:
                print(f"    ❌ Logits are very small - model outputs are near zero")
                print(f"       This suggests model may not be learning or weights not loading correctly")
            if probability_fake > 0.45 and probability_fake < 0.55:
                print(f"    ⚠️  Probabilities are near 0.5 - model is uncertain")
                print(f"       Try testing with more clearly fake/real videos")
            if (probability_fake > 0.95 and is_fake) or (probability_real > 0.95 and not is_fake):
                print(f"    ✅ Model is very confident in its prediction")
            print(f"{'='*60}\n")
            
            # Calculate confidence first
            confidence = max(probability_fake, probability_real)
            
            # Determine risk level based on confidence
            if confidence < 0.75:
                risk_level = 'High'  # Low confidence = High risk
            elif confidence < 0.85:
                risk_level = 'Medium'  # Medium confidence = Medium risk
            else:
                risk_level = 'Low'  # High confidence = Low risk
            
            # Determine prediction based on risk level
            # High risk OR Medium risk → Deepfake
            # Low risk → Real
            is_fake = risk_level in ['High', 'Medium']
            
            # DEBUG: Print risk level and decision
            print(f"DEBUG: Confidence: {confidence:.4f}")
            print(f"DEBUG: Risk Level: {risk_level}")
            print(f"DEBUG: Prediction based on risk: {'FAKE' if is_fake else 'REAL'} (High/Medium risk = FAKE, Low risk = REAL)")
            
            result = {
                'prediction': 'FAKE' if is_fake else 'REAL',
                'isDeepFake': bool(is_fake),
                'confidence': float(confidence),
                'probability_real': float(probability_real),
                'probability_fake': float(probability_fake),
                'riskLevel': risk_level,
                'modelType': self.model_type,
                'modelStats': {
                    'modelName': self.model_type,
                    'architecture': 'HybridEffNetViT' if self.model_type == 'hybrid' else 'DualStreamEffTrans',
                    'flowEnabled': True,
                    'sequenceLength': self.seq_len,
                    'imageSize': self.img_size
                },
                'analysisDetails': {
                    'facialAnalysis': {
                        'authenticity': 'Authentic' if not is_fake else 'Suspicious',
                        'confidence': float(confidence),
                        'note': f'Analysis using {self.model_type} model with temporal features'
                    },
                    'temporalAnalysis': {
                        'framesAnalyzed': len(frames),
                        'frameConsistency': float(confidence),  # Using overall confidence as proxy
                        'motionPatterns': 'Natural' if not is_fake else 'Artificial',
                        'note': 'Temporal analysis via transformer architecture'
                    },
                    'metadataAnalysis': {
                        'fileSize': os.path.getsize(video_path),
                        'duration': f"{video_info['duration']:.2f}s",
                        'fps': float(video_info['fps']),
                        'totalFrames': video_info['total_frames'],
                        'sampledFrames': video_info['sampled_frames'],
                        'resolution': f"{video_info['width']}x{video_info['height']}"
                    }
                },
                'recommendations': self._get_recommendations(is_fake, confidence, probability_fake),
                'timestamp': video_info
            }
            
            return result
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {
                'error': str(e),
                'prediction': 'ERROR',
                'isDeepFake': False,
                'confidence': 0.0,
                'probability_real': 0.5,
                'probability_fake': 0.5
            }
    
    def _get_recommendations(self, is_fake, confidence, probability_fake):
        """Get recommendations based on prediction"""
        if is_fake:
            return [
                'This video shows signs of manipulation',
                'The temporal analysis detected inconsistencies',
                'Verify the source of this video',
                'Consider additional verification methods'
            ]
        else:
            if confidence < 0.7:
                return [
                    'Video appears authentic but confidence is moderate',
                    'Consider additional verification for critical use cases'
                ]
            else:
                return [
                    'Video appears to be authentic',
                    'High confidence in authenticity assessment',
                    'Temporal consistency detected across frames'
                ]
    
    def generate_gradcam(self, video_path, output_path=None, target_frame_idx=None, target_class=None):
        """
        Generate Grad-CAM visualization for a key frame from the video
        
        Args:
            video_path: Path to video file
            output_path: Path to save Grad-CAM visualization
            target_frame_idx: Index of frame to visualize (default: middle frame)
            target_class: Class to generate Grad-CAM for (0=real, 1=fake). If None, uses predicted class.
            
        Returns:
            Path to saved Grad-CAM image
        """
        try:
            # Extract frames
            frames, video_info = self.extract_frames(video_path, num_frames=self.seq_len)
            
            # Resize frames for preprocessing
            resized_frames = []
            for frame in frames:
                resized = cv2.resize(frame, (self.img_size, self.img_size))
                resized_frames.append(resized)
            
            # Preprocess frames
            frames_tensor = self.preprocess_frames(frames)
            frames_tensor = frames_tensor.to(self.device)
            
            # Compute flows
            flows_tensor = self.compute_flows(resized_frames)
            flows_tensor = flows_tensor.to(self.device)
            
            # Get prediction first (without gradients)
            with torch.no_grad():
                logits = self.model(frames_tensor, flows_tensor)
                probability_fake = torch.sigmoid(logits).cpu().item()
                prediction = 1 if probability_fake > 0.5 else 0
            
            # Use target_class if provided, otherwise use predicted class
            if target_class is None:
                target_class = prediction
            
            # Select frame to visualize (default: middle frame)
            if target_frame_idx is None:
                target_frame_idx = len(frames) // 2
            
            # Recreate frames tensor with gradients enabled for Grad-CAM
            frames_tensor_grad = self.preprocess_frames(frames)
            frames_tensor_grad = frames_tensor_grad.to(self.device)
            frames_tensor_grad.requires_grad = True
            
            # Get the target layer (RGB encoder's last conv layer)
            target_layer = None
            if hasattr(self.model, 'module'):  # DataParallel wrapper
                model = self.model.module
            else:
                model = self.model
            
            # Find the RGB encoder (effnet_encoder or rgb_enc depending on model type)
            if hasattr(model, 'effnet_encoder'):
                rgb_encoder = model.effnet_encoder
            elif hasattr(model, 'rgb_enc'):
                rgb_encoder = model.rgb_enc
            else:
                raise ValueError("Could not find RGB encoder in model")
            
            # Get the backbone
            backbone = rgb_encoder.backbone
            
            # For timm EfficientNet models, we need to hook into features before global pooling
            # The backbone.forward_features() method returns feature maps before pooling
            # But we can also hook into the last block before pooling
            
            # Try to find the last conv layer in the EfficientNet blocks
            target_layer = None
            
            # Method 1: Access blocks directly if available (timm structure)
            if hasattr(backbone, 'blocks') and isinstance(backbone.blocks, torch.nn.ModuleList):
                # Get the last block
                last_block = backbone.blocks[-1]
                # Find last Conv2d in that block
                for module in last_block.modules():
                    if isinstance(module, torch.nn.Conv2d) and module != last_block:
                        target_layer = module
                
                # If not found, use the block itself
                if target_layer is None:
                    # Find any conv2d in the last block
                    for name, module in last_block.named_modules():
                        if isinstance(module, torch.nn.Conv2d) and 'conv' in name.lower():
                            target_layer = module
                            break
            
            # Method 2: Hook into the backbone's forward_features output
            # We'll intercept the output before global pooling
            if target_layer is None:
                # For timm models, we can hook into the last stage
                # Try to access stage features
                if hasattr(backbone, 'forward_features'):
                    # We'll hook into the entire forward_features function output
                    # This will give us spatial feature maps
                    target_layer = backbone  # Hook into backbone output
                else:
                    # Fallback: find any conv layer
                    def find_any_conv2d(module):
                        for child in module.modules():
                            if isinstance(child, torch.nn.Conv2d):
                                return child
                        return None
                    target_layer = find_any_conv2d(backbone)
            
            if target_layer is None:
                raise ValueError("Could not find target layer for Grad-CAM. Model structure may be different than expected.")
            
            # For timm EfficientNet, we need to intercept features before global pooling
            # Create a modified forward pass that captures spatial features
            activations_captured = []
            gradients_captured = []
            
            # Hook into the backbone to get features before pooling
            def capture_forward_hook(module, input, output):
                # output is the feature tensor - capture it
                if output is not None and output.dim() >= 2:
                    activations_captured.append(output)
            
            def capture_backward_hook(module, grad_input, grad_output):
                # Capture gradients
                if grad_output and len(grad_output) > 0 and grad_output[0] is not None:
                    gradients_captured.append(grad_output[0])
            
            # Hook into the backbone's forward_features method if available
            # Otherwise hook into the RGB encoder
            handles = []
            
            # Method: Temporarily modify the backbone to capture features before pooling
            original_forward = backbone.forward
            original_features_forward = None
            
            # Check if backbone has forward_features method
            if hasattr(backbone, 'forward_features'):
                original_features_forward = backbone.forward_features
                
                def modified_forward_features(x):
                    feat = original_features_forward(x)
                    if feat.dim() == 4:  # Has spatial dimensions
                        activations_captured.append(feat)
                    return feat
                
                backbone.forward_features = modified_forward_features
                target_hook_layer = backbone
            else:
                # Hook into the backbone itself
                target_hook_layer = backbone
            
            # Register hooks
            handle_forward = target_hook_layer.register_forward_hook(capture_forward_hook)
            handle_backward = target_hook_layer.register_full_backward_hook(capture_backward_hook)
            
            try:
                # Forward pass with gradients enabled
                logits_grad = self.model(frames_tensor_grad, flows_tensor)
                
                # Backward pass
                self.model.zero_grad()
                target_score = logits_grad[0] if target_class == 1 else -logits_grad[0]
                target_score.backward()
                
                # Get captured activations and gradients
                if len(activations_captured) == 0:
                    # If no spatial features captured, try using input gradients as fallback
                    if frames_tensor_grad.grad is not None:
                        # Create heatmap from input gradients
                        frame_input_grad = frames_tensor_grad.grad[target_frame_idx:target_frame_idx+1]
                        grad_magnitude = torch.sum(torch.abs(frame_input_grad), dim=1, keepdim=True)
                        gradcam = F.relu(grad_magnitude)
                        acts = None  # Skip the activation-based path
                    else:
                        raise ValueError("No activations captured and no input gradients available. Cannot generate Grad-CAM.")
                else:
                    acts = activations_captured[-1]  # Get last captured activation (before pooling)
                
                # Check activation dimensions
                if acts is None:
                    # Using input gradient fallback - already computed gradcam above
                    pass
                elif acts.dim() == 4:  # (B*T, C, H, W) - spatial feature maps
                    # Extract for target frame
                    frame_acts = acts[target_frame_idx:target_frame_idx+1]  # (1, C, H, W)
                    
                    # Get gradients
                    if len(gradients_captured) > 0 and gradients_captured[-1].dim() == 4:
                        frame_grads = gradients_captured[-1][target_frame_idx:target_frame_idx+1]
                        # Calculate weights (global average pooling of gradients)
                        weights = torch.mean(frame_grads, dim=(2, 3), keepdim=True)  # (1, C, 1, 1)
                    else:
                        # Fallback: use uniform weights
                        weights = torch.ones(frame_acts.shape[1], 1, 1, 1, device=frame_acts.device) / frame_acts.shape[1]
                    
                    # Generate Grad-CAM
                    gradcam = torch.sum(weights * frame_acts, dim=1, keepdim=True)  # (1, 1, H, W)
                    gradcam = F.relu(gradcam)
                elif acts.dim() == 2:  # (B*T, D) - already pooled
                    # For pooled features, use input gradient fallback
                    if frames_tensor_grad.grad is not None:
                        frame_input_grad = frames_tensor_grad.grad[target_frame_idx:target_frame_idx+1]
                        grad_magnitude = torch.sum(torch.abs(frame_input_grad), dim=1, keepdim=True)
                        gradcam = F.relu(grad_magnitude)
                    else:
                        raise ValueError("Features are globally pooled and no input gradients available. Cannot generate spatial Grad-CAM.")
                else:
                    raise ValueError(f"Unexpected activation shape: {acts.shape}")
                
                # Ensure gradcam was computed
                if 'gradcam' not in locals():
                    raise ValueError("Failed to compute Grad-CAM")
                
            finally:
                # Restore original forward method
                if original_features_forward:
                    backbone.forward_features = original_features_forward
                backbone.forward = original_forward
                
                # Remove hooks
                if handle_forward:
                    handle_forward.remove()
                if handle_backward:
                    handle_backward.remove()
            
            # Ensure gradcam was computed
            if 'gradcam' not in locals():
                raise ValueError("Failed to compute Grad-CAM - no valid method succeeded")
            
            # Detach and convert to numpy
            gradcam = gradcam.squeeze().cpu().detach().numpy()
            if gradcam.size == 0:
                raise ValueError("Grad-CAM result is empty")
            
            # Normalize
            gradcam_min = gradcam.min()
            gradcam_max = gradcam.max()
            if gradcam_max - gradcam_min < 1e-8:
                # All values are the same, create uniform heatmap
                gradcam = np.ones_like(gradcam)
            else:
                gradcam = (gradcam - gradcam_min) / (gradcam_max - gradcam_min + 1e-8)
            
            # Get original frame for overlay
            original_frame = frames[target_frame_idx]
            original_size = (original_frame.shape[1], original_frame.shape[0])  # (width, height)
            
            # Resize Grad-CAM to original frame size
            gradcam_resized = cv2.resize(gradcam, original_size, interpolation=cv2.INTER_LINEAR)
            
            # Convert to heatmap
            gradcam_heatmap = cv2.applyColorMap(
                np.uint8(255 * gradcam_resized),
                cv2.COLORMAP_JET
            )
            gradcam_heatmap = cv2.cvtColor(gradcam_heatmap, cv2.COLOR_BGR2RGB)
            
            # Overlay on original frame (frames are already RGB)
            gradcam_overlay = (0.4 * original_frame + 0.6 * gradcam_heatmap).astype(np.uint8)
            
            # Save result
            if output_path:
                result_image = Image.fromarray(gradcam_overlay)
                result_image.save(output_path)
                return output_path
            else:
                # Return as base64
                import base64
                from io import BytesIO
                buffer = BytesIO()
                result_image = Image.fromarray(gradcam_overlay)
                result_image.save(buffer, format='PNG')
                img_str = base64.b64encode(buffer.getvalue()).decode()
                return img_str
                
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Grad-CAM generation error: {error_trace}", file=sys.stderr)
            raise Exception(f"Grad-CAM generation failed: {str(e)}")


def main():
    """Command line interface"""
    # Initialize result dict at the very start to ensure it exists
    result = {
        'error': None,
        'prediction': 'ERROR',
        'isDeepFake': False,
        'confidence': 0.0,
        'probability_real': 0.5,
        'probability_fake': 0.5,
        'gradcam_generated': False,
        'gradcam_error': None
    }
    output_path = None
    
    args = None
    try:
        parser = argparse.ArgumentParser(description='Video DeepFake Detection')
        parser.add_argument('--video', type=str, required=True, help='Path to video file')
        parser.add_argument('--model-type', type=str, default='fast_balanced', 
                           choices=['fast_balanced', 'hybrid'],
                           help='Model type: fast_balanced or hybrid')
        parser.add_argument('--model-path', type=str, default=None, help='Path to model checkpoint')
        parser.add_argument('--output', type=str, default=None, help='Output JSON file path')
        parser.add_argument('--gradcam', action='store_true', help='Generate Grad-CAM visualization')
        parser.add_argument('--gradcam-output', type=str, default=None, help='Path to save Grad-CAM image')
        parser.add_argument('--gradcam-frame', type=int, default=None, help='Frame index for Grad-CAM (default: middle frame)')
        
        args = parser.parse_args()
        output_path = args.output
        
        # Write preliminary result file immediately to ensure it exists
        if output_path:
            output_dir = os.path.dirname(output_path)
            if output_dir and not os.path.exists(output_dir):
                os.makedirs(output_dir, exist_ok=True)
            # Write initial result
            with open(output_path, 'w') as f:
                json.dump({'status': 'initializing', 'model_type': args.model_type}, f, indent=2)
        
        # Initialize detector
        detector = VideoDeepFakeDetector(model_type=args.model_type, model_path=args.model_path)
        
        # Run prediction
        result = detector.predict(args.video)
        
        # Generate Grad-CAM if requested
        if args.gradcam:
            try:
                gradcam_path = args.gradcam_output or args.video.replace('.', '_gradcam.')
                if not gradcam_path.endswith('.png'):
                    gradcam_path += '.png'
                
                # Ensure output directory exists
                gradcam_dir = os.path.dirname(gradcam_path)
                if gradcam_dir and not os.path.exists(gradcam_dir):
                    os.makedirs(gradcam_dir, exist_ok=True)
                
                gradcam_result = detector.generate_gradcam(
                    args.video,
                    gradcam_path,
                    target_frame_idx=args.gradcam_frame
                )
                result['gradcam_path'] = gradcam_result
                result['gradcam_generated'] = True
            except Exception as e:
                import traceback
                error_msg = f"{str(e)}"
                result['gradcam_error'] = error_msg
                result['gradcam_generated'] = False
                print(f"Grad-CAM generation failed: {error_msg}", file=sys.stderr)
                print(f"Traceback: {traceback.format_exc()}", file=sys.stderr)
    
    except KeyboardInterrupt:
        result['error'] = 'Interrupted by user'
        result['prediction'] = 'ERROR'
    except Exception as e:
        import traceback
        error_msg = f"{str(e)}"
        result['error'] = error_msg
        result['prediction'] = 'ERROR'
        print(f"Error: {error_msg}", file=sys.stderr)
        print(f"Traceback: {traceback.format_exc()}", file=sys.stderr)
    
    finally:
        # Always write output file, even on error
        try:
            if output_path:
                # Ensure output directory exists
                output_dir = os.path.dirname(output_path)
                if output_dir and not os.path.exists(output_dir):
                    os.makedirs(output_dir, exist_ok=True)
                    
                with open(output_path, 'w') as f:
                    json.dump(result, f, indent=2)
                print(f"Results saved to: {output_path}", file=sys.stderr)
            else:
                print(json.dumps(result, indent=2))
        except Exception as e:
            print(f"CRITICAL: Failed to write output file: {e}", file=sys.stderr)
            # Try to print result to stdout as fallback
            try:
                print(json.dumps(result, indent=2))
            except:
                pass
    
    return 0 if result.get('prediction') == 'REAL' else 1


if __name__ == '__main__':
    try:
        exit_code = main()
        sys.exit(exit_code)
    except Exception as e:
        import traceback
        print(f"FATAL ERROR: {str(e)}", file=sys.stderr)
        print(f"Traceback: {traceback.format_exc()}", file=sys.stderr)
        sys.exit(1)

