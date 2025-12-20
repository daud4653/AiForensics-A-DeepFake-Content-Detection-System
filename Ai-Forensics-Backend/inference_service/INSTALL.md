# Installing Python Dependencies

The inference services require Python packages to be installed in a virtual environment.

## Quick Setup (Windows)

1. Navigate to the inference_service directory:
```bash
cd Ai-Forensics-Backend\inference_service
```

2. Run the setup script:
```bash
setup_venv.bat
```

## Quick Setup (Linux/Mac)

1. Navigate to the inference_service directory:
```bash
cd Ai-Forensics-Backend/inference_service
```

2. Make the script executable and run it:
```bash
chmod +x setup_venv.sh
./setup_venv.sh
```

## Manual Setup

If the automated script doesn't work, follow these steps:

### Step 1: Activate the Virtual Environment

**Windows:**
```bash
cd "Ai-Forensics-Backend\DeepFake Models\image_detection\DeepFake"
venv\Scripts\activate
```

**Linux/Mac:**
```bash
cd "Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake"
source venv/bin/activate
```

### Step 2: Install Dependencies

```bash
cd ../../../inference_service
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3: Verify Installation

Test that torch is installed:
```bash
python -c "import torch; print(f'PyTorch version: {torch.__version__}')"
```

You should see the PyTorch version printed.

## What Gets Installed

The following packages will be installed:
- **torch, torchvision, torchaudio**: PyTorch and related libraries
- **Pillow**: Image processing
- **opencv-python**: Video frame extraction
- **soundfile, librosa**: Audio processing
- **numpy, scipy**: Numerical computing
- **tqdm**: Progress bars
- **scikit-learn**: Machine learning utilities

## Troubleshooting

### "No module named 'torch'"
- Make sure you activated the venv before installing
- Try: `pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118` (for CUDA) or `pip install torch torchvision torchaudio` (for CPU)

### Installation is slow
- PyTorch is a large package. This is normal and may take 5-10 minutes.

### Permission errors
- On Linux/Mac, you might need `sudo`, but it's better to use a venv (which doesn't need sudo)

### CUDA/GPU Support
- For GPU support, install the CUDA version of PyTorch:
  ```bash
  pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
  ```

## After Installation

Once installed, restart your Node.js server and try uploading an image or audio file again.


