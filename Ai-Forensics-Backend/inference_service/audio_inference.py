"""
Audio DeepFake Detection Inference Service
Can be called via HTTP (Flask) or command line
"""
import sys
import os
import json
import argparse
from pathlib import Path
import torch
import torchaudio
from torchaudio.transforms import Resample
import numpy as np

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent / "DeepFake Models" / "audio_detection"))
from models.lstm import SimpleLSTM
from module.lfcc import LFCC

class AudioDeepFakeDetector:
    def __init__(self, model_path=None, device=None):
        """Initialize the audio deepfake detector"""
        self.device = device or ('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {self.device}")
        
        # Default model path
        if model_path is None:
            # Try to find the best model
            saved_dir = Path(__file__).parent.parent / "DeepFake Models" / "audio_detection" / "saved"
            model_path = saved_dir / "SimpleLSTM_lfcc_I" / "best.pt"
            if not model_path.exists():
                # Try alternative path
                model_path = saved_dir / "SimpleLSTM_lfcc_O" / "best.pt"
        
        self.model_path = Path(model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model not found: {self.model_path}")
        
        # Load model
        self.model = self._load_model()
        
        # Initialize feature extractor
        self.lfcc_transform = LFCC(
            sample_rate=16000,
            n_lin=128,
            n_lfcc=40,
        ).to(self.device)
        
        self.delta_transform = torchaudio.transforms.ComputeDeltas(
            win_length=5, mode="replicate"
        ).to(self.device)
    
    def _load_model(self):
        """Load the trained model"""
        print(f"Loading model from: {self.model_path}")
        checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)
        
        # Initialize model
        model = SimpleLSTM(
            feat_dim=40,
            time_dim=972,
            mid_dim=30,
            out_dim=1,
        ).to(self.device)
        
        # Load weights
        state_dict = checkpoint.get('state_dict', checkpoint)
        model.load_state_dict(state_dict)
        model.eval()
        
        print(f"Model loaded successfully (epoch {checkpoint.get('epoch', 'unknown')})")
        return model
    
    def _load_and_preprocess_audio(self, audio_path):
        """Load and preprocess audio file"""
        audio_path = Path(audio_path)
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        
        # Load audio
        try:
            waveform, sample_rate = torchaudio.load(str(audio_path), backend="soundfile")
        except:
            import soundfile as sf
            data, sample_rate = sf.read(str(audio_path), dtype='float32')
            waveform = torch.from_numpy(data)
            if waveform.ndim == 1:
                waveform = waveform.unsqueeze(0)
            elif waveform.ndim == 2:
                waveform = waveform.transpose(0, 1)
        
        # Convert to mono
        if waveform.shape[0] > 1:
            waveform = torch.mean(waveform, dim=0, keepdim=True)
        
        # Resample to 16kHz
        if sample_rate != 16000:
            resampler = Resample(orig_freq=sample_rate, new_freq=16000)
            waveform = resampler(waveform)
        
        # Normalize
        waveform = waveform / (torch.abs(waveform).max() + 1e-8)
        
        return waveform, 16000
    
    def _chunk_audio(self, waveform, chunk_size=64600):
        """Split audio into chunks"""
        waveform = waveform.squeeze(0)
        total_length = waveform.shape[0]
        
        if total_length <= chunk_size:
            # Pad if needed
            if total_length < chunk_size:
                num_repeats = int(chunk_size / total_length) + 1
                waveform = torch.tile(waveform, (num_repeats,))[:chunk_size]
            return [waveform]
        
        chunks = []
        start = 0
        hop_size = chunk_size // 2  # 50% overlap
        
        while start < total_length:
            end = start + chunk_size
            if end <= total_length:
                chunk = waveform[start:end]
            else:
                chunk = waveform[start:]
                if chunk.shape[0] < chunk_size:
                    num_repeats = int(chunk_size / chunk.shape[0]) + 1
                    chunk = torch.tile(chunk, (num_repeats,))[:chunk_size]
            chunks.append(chunk)
            start += hop_size
            if end >= total_length:
                break
        
        return chunks
    
    def _extract_features(self, chunk):
        """Extract LFCC features from audio chunk"""
        if chunk.ndim == 1:
            chunk = chunk.unsqueeze(0)
        
        chunk = chunk.to(self.device)
        
        # Extract LFCC
        lfcc = self.lfcc_transform(chunk)  # (1, 40, time_frames)
        
        # Compute delta and double-delta
        delta = self.delta_transform(lfcc)
        double_delta = self.delta_transform(delta)
        
        # Concatenate
        features = torch.cat([lfcc, delta, double_delta], dim=1)  # (1, 120, time_frames)
        
        # Pad or trim to 972 frames
        current_time = features.shape[2]
        target_time = 972
        
        if current_time == target_time:
            pass
        elif current_time > target_time:
            features = features[:, :, :target_time]
        else:
            num_repeats = (target_time // current_time) + 1
            features = features.repeat(1, 1, num_repeats)
            features = features[:, :, :target_time]
        
        # Use only LFCC part (first 40 features)
        lfcc_only = features[:, :40, :]  # (1, 40, 972)
        
        return lfcc_only
    
    def predict(self, audio_path, chunk_strategy='average'):
        """
        Predict if an audio file is real or fake
        
        Args:
            audio_path: Path to audio file
            chunk_strategy: 'average', 'majority', or 'max_confidence'
            
        Returns:
            Dictionary with prediction results
        """
        try:
            # Load and preprocess audio
            waveform, sample_rate = self._load_and_preprocess_audio(audio_path)
            duration = waveform.shape[1] / sample_rate
            
            # Split into chunks
            chunks = self._chunk_audio(waveform)
            
            # Process each chunk
            chunk_results = []
            for i, chunk in enumerate(chunks):
                # Extract features
                features = self._extract_features(chunk)
                
                # Predict
                with torch.no_grad():
                    output = self.model(features)  # (1, 1)
                    probability = torch.sigmoid(output).item()
                
                chunk_results.append({
                    'prediction': 1 if probability >= 0.5 else 0,
                    'probability_real': probability,
                    'probability_fake': 1 - probability
                })
            
            # Aggregate predictions
            if chunk_strategy == 'average':
                avg_prob_real = np.mean([r['probability_real'] for r in chunk_results])
                avg_prob_fake = 1 - avg_prob_real
                final_pred = int(avg_prob_real >= 0.5)
                confidence = max(avg_prob_real, avg_prob_fake)
            elif chunk_strategy == 'majority':
                votes = [r['prediction'] for r in chunk_results]
                final_pred = int(np.mean(votes) >= 0.5)
                if final_pred == 1:
                    avg_prob_real = np.mean([r['probability_real'] for r in chunk_results])
                    avg_prob_fake = 1 - avg_prob_real
                else:
                    avg_prob_fake = np.mean([r['probability_fake'] for r in chunk_results])
                    avg_prob_real = 1 - avg_prob_fake
                confidence = max(avg_prob_real, avg_prob_fake)
            else:  # max_confidence
                confidences = [max(r['probability_real'], r['probability_fake']) for r in chunk_results]
                max_idx = np.argmax(confidences)
                best_result = chunk_results[max_idx]
                final_pred = best_result['prediction']
                avg_prob_real = best_result['probability_real']
                avg_prob_fake = best_result['probability_fake']
                confidence = confidences[max_idx]
            
            result = {
                'prediction': 'REAL' if final_pred == 1 else 'FAKE',
                'isDeepFake': final_pred == 0,
                'confidence': float(confidence),
                'probability_real': float(avg_prob_real),
                'probability_fake': float(avg_prob_fake),
                'riskLevel': 'High' if avg_prob_fake > 0.7 else 'Medium' if avg_prob_fake > 0.4 else 'Low',
                'analysisDetails': {
                    'audioAnalysis': {
                        'voicePattern': 'Authentic' if final_pred == 1 else 'Synthetic',
                        'frequency': 'Natural' if final_pred == 1 else 'Artificial',
                        'confidence': float(confidence)
                    },
                    'metadataAnalysis': {
                        'fileSize': os.path.getsize(audio_path),
                        'duration': f"{duration:.2f}s",
                        'sampleRate': sample_rate,
                        'numChunks': len(chunks)
                    }
                },
                'recommendations': self._get_recommendations(final_pred, confidence),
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
        if prediction == 0:  # FAKE
            return [
                'This audio shows signs of AI-generated speech',
                'Verify the source of this audio',
                'Cross-reference with known authentic recordings',
                'Consider additional verification methods'
            ]
        else:  # REAL
            if confidence < 0.7:
                return [
                    'Audio appears authentic but confidence is moderate',
                    'Consider additional verification for critical use cases'
                ]
            else:
                return [
                    'Audio appears to be authentic',
                    'High confidence in authenticity assessment'
                ]


def main():
    """Command line interface"""
    parser = argparse.ArgumentParser(description='Audio DeepFake Detection')
    parser.add_argument('--audio', type=str, required=True, help='Path to audio file')
    parser.add_argument('--model', type=str, default=None, help='Path to model checkpoint')
    parser.add_argument('--strategy', type=str, default='average', choices=['average', 'majority', 'max_confidence'])
    parser.add_argument('--output', type=str, default=None, help='Output JSON file path')
    
    try:
        args = parser.parse_args()
        
        # Initialize detector
        detector = AudioDeepFakeDetector(model_path=args.model)
        
        # Run prediction
        result = detector.predict(args.audio, chunk_strategy=args.strategy)
        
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


