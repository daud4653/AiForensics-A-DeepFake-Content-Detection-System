"""
Video DeepFake Detection Inference Service

NOTE: This implementation uses the image detection model on extracted frames.
This is a valid approach but a dedicated video model (analyzing temporal features)
would provide better accuracy. For now, we extract frames and analyze each one.

Future improvement: Train a dedicated video model that analyzes:
- Temporal consistency across frames
- Motion patterns
- Frame-to-frame transitions
- Audio-visual synchronization
"""
import sys
import os
import json
import argparse
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
import tempfile

# Import image detector
sys.path.insert(0, str(Path(__file__).parent))
from image_inference import ImageDeepFakeDetector

class VideoDeepFakeDetector:
    def __init__(self, model_path=None, device=None):
        """Initialize the video deepfake detector"""
        # Use image detector for frame analysis
        self.image_detector = ImageDeepFakeDetector(model_path=model_path, device=device)
    
    def extract_frames(self, video_path, num_frames=10):
        """
        Extract frames from video
        
        Args:
            video_path: Path to video file
            num_frames: Number of frames to extract
            
        Returns:
            List of frame images (PIL Images)
        """
        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise ValueError(f"Could not open video: {video_path}")
        
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        duration = total_frames / fps if fps > 0 else 0
        
        # Calculate frame indices to sample
        if total_frames <= num_frames:
            frame_indices = list(range(total_frames))
        else:
            frame_indices = np.linspace(0, total_frames - 1, num_frames, dtype=int).tolist()
        
        frames = []
        for idx in frame_indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
            ret, frame = cap.read()
            if ret:
                # Convert BGR to RGB
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                frames.append(Image.fromarray(frame_rgb))
        
        cap.release()
        
        return frames, {
            'total_frames': total_frames,
            'fps': fps,
            'duration': duration,
            'sampled_frames': len(frames)
        }
    
    def predict(self, video_path, num_frames=10, frame_strategy='majority'):
        """
        Predict if a video is real or fake
        
        Args:
            video_path: Path to video file
            num_frames: Number of frames to analyze
            frame_strategy: 'majority', 'average', or 'max_confidence'
            
        Returns:
            Dictionary with prediction results
        """
        try:
            # Extract frames
            frames, video_info = self.extract_frames(video_path, num_frames)
            
            if not frames:
                raise ValueError("No frames extracted from video")
            
            # Analyze each frame
            frame_results = []
            temp_files = []
            
            for i, frame in enumerate(frames):
                # Save frame to temporary file
                temp_file = tempfile.NamedTemporaryFile(suffix='.jpg', delete=False)
                frame.save(temp_file.name, 'JPEG')
                temp_files.append(temp_file.name)
                
                # Analyze frame
                result = self.image_detector.predict(temp_file.name)
                if 'error' not in result:
                    frame_results.append({
                        'frame': i + 1,
                        'prediction': result['prediction'],
                        'isDeepFake': result['isDeepFake'],
                        'confidence': result['confidence'],
                        'probability_real': result['probability_real'],
                        'probability_fake': result['probability_fake']
                    })
            
            # Clean up temp files
            for temp_file in temp_files:
                try:
                    os.unlink(temp_file)
                except:
                    pass
            
            if not frame_results:
                raise ValueError("No valid frame predictions")
            
            # Aggregate frame predictions
            if frame_strategy == 'majority':
                fake_count = sum(1 for r in frame_results if r['isDeepFake'])
                real_count = len(frame_results) - fake_count
                final_pred = fake_count > real_count
                avg_prob_fake = np.mean([r['probability_fake'] for r in frame_results])
                avg_prob_real = 1 - avg_prob_fake
                confidence = max(avg_prob_fake, avg_prob_real)
            elif frame_strategy == 'average':
                avg_prob_fake = np.mean([r['probability_fake'] for r in frame_results])
                avg_prob_real = 1 - avg_prob_fake
                final_pred = avg_prob_fake > 0.5
                confidence = max(avg_prob_fake, avg_prob_real)
            else:  # max_confidence
                confidences = [r['confidence'] for r in frame_results]
                max_idx = np.argmax(confidences)
                best_result = frame_results[max_idx]
                final_pred = best_result['isDeepFake']
                avg_prob_fake = best_result['probability_fake']
                avg_prob_real = best_result['probability_real']
                confidence = best_result['confidence']
            
            # Calculate temporal consistency
            fake_ratio = sum(1 for r in frame_results if r['isDeepFake']) / len(frame_results)
            temporal_consistency = 1.0 - abs(fake_ratio - (1 if final_pred else 0))
            
            result = {
                'prediction': 'FAKE' if final_pred else 'REAL',
                'isDeepFake': final_pred,
                'confidence': float(confidence),
                'probability_real': float(avg_prob_real),
                'probability_fake': float(avg_prob_fake),
                'riskLevel': 'High' if avg_prob_fake > 0.7 else 'Medium' if avg_prob_fake > 0.4 else 'Low',
                'analysisMethod': 'frame_extraction',  # Indicate we're using frame extraction
                'analysisDetails': {
                    'facialAnalysis': {
                        'authenticity': 'Authentic' if not final_pred else 'Suspicious',
                        'confidence': float(confidence),
                        'temporalConsistency': float(temporal_consistency),
                        'note': 'Analysis based on individual frame detection'
                    },
                    'temporalAnalysis': {
                        'frameConsistency': float(temporal_consistency),
                        'motionPatterns': 'Natural' if temporal_consistency > 0.7 else 'Artificial',
                        'framesAnalyzed': len(frame_results),
                        'fakeFrameRatio': float(fake_ratio),
                        'note': 'Limited temporal analysis - dedicated video model would provide better results'
                    },
                    'metadataAnalysis': {
                        'fileSize': os.path.getsize(video_path),
                        'duration': f"{video_info['duration']:.2f}s",
                        'fps': video_info['fps'],
                        'totalFrames': video_info['total_frames'],
                        'sampledFrames': video_info['sampled_frames']
                    }
                },
                'frameResults': frame_results[:5],  # Include first 5 frame results
                'recommendations': self._get_recommendations(final_pred, confidence, temporal_consistency),
                'timestamp': str(video_info)
            }
            
            return result
            
        except Exception as e:
            return {
                'error': str(e),
                'prediction': 'ERROR',
                'isDeepFake': False,
                'confidence': 0.0
            }
    
    def _get_recommendations(self, is_fake, confidence, temporal_consistency):
        """Get recommendations based on prediction"""
        if is_fake:
            return [
                'This video shows signs of manipulation',
                'Verify the source of this video',
                'Check for inconsistencies across frames',
                'Consider additional verification methods'
            ]
        else:
            if confidence < 0.7 or temporal_consistency < 0.7:
                return [
                    'Video appears authentic but confidence is moderate',
                    'Some inconsistencies detected across frames',
                    'Consider additional verification for critical use cases'
                ]
            else:
                return [
                    'Video appears to be authentic',
                    'High temporal consistency detected',
                    'High confidence in authenticity assessment'
                ]


def main():
    """Command line interface"""
    parser = argparse.ArgumentParser(description='Video DeepFake Detection')
    parser.add_argument('--video', type=str, required=True, help='Path to video file')
    parser.add_argument('--model', type=str, default=None, help='Path to image model checkpoint')
    parser.add_argument('--frames', type=int, default=10, help='Number of frames to analyze')
    parser.add_argument('--strategy', type=str, default='majority', choices=['majority', 'average', 'max_confidence'])
    parser.add_argument('--output', type=str, default=None, help='Output JSON file path')
    
    args = parser.parse_args()
    
    # Initialize detector
    detector = VideoDeepFakeDetector(model_path=args.model)
    
    # Run prediction
    result = detector.predict(args.video, num_frames=args.frames, frame_strategy=args.strategy)
    
    # Output results
    if args.output:
        with open(args.output, 'w') as f:
            json.dump(result, f, indent=2)
        print(f"Results saved to: {args.output}")
    else:
        print(json.dumps(result, indent=2))
    
    return 0 if result.get('prediction') == 'REAL' else 1


if __name__ == '__main__':
    sys.exit(main())

