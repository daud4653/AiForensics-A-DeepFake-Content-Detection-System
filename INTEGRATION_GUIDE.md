# AI Models Integration Guide

This document describes how the AI models have been integrated into the web application.

## Architecture Overview

The integration follows a three-tier architecture:

1. **Frontend (React)**: Upload components that send files to the backend
2. **Backend (Node.js/Express)**: Handles file uploads and orchestrates AI inference
3. **AI Services (Python)**: Run deepfake detection models

## Components

### 1. Python Inference Services

Located in `Ai-Forensics-Backend/inference_service/`:

- **image_inference.py**: Detects deepfakes in images using the Hybrid EfficientNet-ViT model
- **audio_inference.py**: Detects AI-generated speech using LSTM model
- **video_inference.py**: Extracts frames from videos and uses image detection

### 2. Node.js Integration Layer

- **inferenceService.js**: Service that calls Python scripts via subprocess
- **server.js**: Updated with:
  - Multer for file upload handling
  - New API endpoints: `/api/media/upload-and-analyze`
  - File serving from `/uploads` directory

### 3. Frontend Components

Updated components in `Frontend2/src/components/`:

- **ImageUpload.jsx**: Uploads images, displays real-time analysis results
- **AudioUpload.jsx**: Uploads audio files, shows voice pattern analysis
- **VideoUpload.jsx**: Uploads videos, displays temporal consistency analysis

## API Endpoints

### POST `/api/media/upload-and-analyze`

Uploads a file and runs AI analysis.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `file` (file upload)

**Response:**
```json
{
  "media": { ... },
  "analysis": {
    "prediction": "REAL" | "FAKE",
    "isDeepFake": boolean,
    "confidence": float,
    "probability_real": float,
    "probability_fake": float,
    "riskLevel": "Low" | "Medium" | "High",
    "analysisDetails": { ... },
    "recommendations": [ ... ]
  }
}
```

## Setup Instructions

### 1. Backend Setup

```bash
cd Ai-Forensics-Backend
npm install
```

### 2. Python Dependencies

```bash
cd inference_service
pip install -r requirements.txt
```

### 3. Model Files

Ensure these model files exist:
- `DeepFake Models/image_detection/DeepFake/best_deepfake_model.pth`
- `DeepFake Models/audio_detection/saved/SimpleLSTM_lfcc_I/best.pt`

### 4. Environment Variables

Create `.env` file in `Ai-Forensics-Backend/`:
```
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

### 5. Frontend Configuration

Set API URL in `Frontend2/.env`:
```
VITE_API_URL=http://localhost:5000
```

## Running the Application

1. **Start Backend:**
```bash
cd Ai-Forensics-Backend
npm start
```

2. **Start Frontend:**
```bash
cd Frontend2
npm run dev
```

3. **Access Application:**
   - Frontend: http://localhost:5173 (or your Vite port)
   - Backend API: http://localhost:5000

## Features

### Image Detection
- Supports PNG, JPG, JPEG formats
- Uses Hybrid EfficientNet-ViT model
- Returns confidence scores and recommendations

### Audio Detection
- Supports MP3, WAV, FLAC formats
- Uses LSTM model with LFCC features
- Analyzes voice patterns and frequency characteristics

### Video Detection
- **Currently Disabled**: Video analysis is not yet available
- The VideoUpload component is visible but disabled
- Future implementation will support MP4, AVI, MKV, MOV formats

## Error Handling

- File upload errors are caught and displayed to users
- Python script errors are logged and returned as error responses
- Frontend shows user-friendly error messages
- Timeouts are set for long-running operations (60s image, 120s audio, 180s video)

## Performance Considerations

- Image analysis: ~2-5 seconds
- Audio analysis: ~5-15 seconds (depends on length)
- Video analysis: Not available yet

## Future Improvements

- Add batch processing for multiple files
- Implement caching for repeated analyses
- Add progress updates via WebSockets
- Support for larger file sizes with chunked uploads
- GPU acceleration for faster inference

