# AiForensics-A-DeepFake-Content-Detection-System

A comprehensive multi-modal deepfake detection system that addresses image, audio, and video deepfakes through specialized deep learning architectures.

## Overview

This project implements state-of-the-art deepfake detection models across three modalities:

- **Image Detection**: Custom CNN architecture with multi-scale feature extraction, CBAM attention, and residual connections
- **Audio Detection**: Bidirectional LSTM network trained on LFCC features
- **Video Detection**: Hybrid architectures combining EfficientNet-B4 with Vision Transformers and optical flow analysis

## Features

- Multi-modal deepfake detection (Image, Audio, Video)
- High accuracy models (99%+ on validation sets)
- Comprehensive visualization tools
- IEEE research paper documentation
- RESTful API for inference

## Project Structure

```
├── Ai-Forensics-Backend/
│   ├── DeepFake Models/
│   │   ├── image_detection/     # Image deepfake detection models
│   │   ├── audio_detection/     # Audio deepfake detection models
│   │   ├── video_detection/     # Video deepfake detection models
│   │   └── ieee_paper.tex       # Research paper
│   └── inference_service/       # API service for model inference
└── Frontend2/                   # React frontend application
```

## Getting Started

See individual module README files for setup instructions:
- [Image Detection](Ai-Forensics-Backend/DeepFake%20Models/image_detection/DeepFake/README.md)
- [Audio Detection](Ai-Forensics-Backend/DeepFake%20Models/audio_detection/README.md)
- [Video Detection](Ai-Forensics-Backend/DeepFake%20Models/video_detection/README.md)
- [Inference Service](Ai-Forensics-Backend/inference_service/README.md)

## License

This project is part of a research initiative on deepfake detection and digital media authentication.

