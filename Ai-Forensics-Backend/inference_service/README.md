# AI Inference Services

This directory contains Python inference services for deepfake detection.

## Setup

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Ensure you have the trained models:
   - Image model: `../DeepFake Models/image_detection/DeepFake/best_deepfake_model.pth`
   - Audio model: `../DeepFake Models/audio_detection/saved/SimpleLSTM_lfcc_I/best.pt`

## Usage

### Image Detection
```bash
python image_inference.py --image path/to/image.jpg --output result.json
```

### Audio Detection
```bash
python audio_inference.py --audio path/to/audio.wav --strategy average --output result.json
```

### Video Detection
```bash
python video_inference.py --video path/to/video.mp4 --frames 10 --strategy majority --output result.json
```

## Integration

These services are called from the Node.js backend via `inferenceService.js`. The services:
1. Accept file paths as input
2. Run AI model inference
3. Return JSON results with predictions and confidence scores

## API Response Format

All services return a JSON object with:
- `prediction`: "REAL" or "FAKE"
- `isDeepFake`: boolean
- `confidence`: float (0-1)
- `probability_real`: float (0-1)
- `probability_fake`: float (0-1)
- `riskLevel`: "Low", "Medium", or "High"
- `analysisDetails`: object with detailed analysis
- `recommendations`: array of recommendation strings


