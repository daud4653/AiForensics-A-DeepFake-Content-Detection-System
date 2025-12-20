# DeepFake Detection Model

Custom deep learning model for deepfake detection using the SIDA dataset. Target accuracy: 94-95%.

## Project Structure

```
DeepFake/
├── config.py          # Configuration settings
├── model.py           # Model architecture
├── dataset.py         # Dataset loading and preprocessing
├── train.py           # Training functions
├── utils.py           # Utility functions (visualization, evaluation)
├── main.py            # Main script to run training
└── README.md          # This file
```

## Features

- **Custom Architecture**: Multi-scale feature extraction, CBAM attention, residual connections
- **GPU Acceleration**: Automatic GPU detection with multi-GPU support
- **Memory Efficient**: Streaming dataset loading to prevent crashes
- **Balanced Dataset**: 40K train, 10K val, 10K test (balanced real/fake)
- **Best Model Saving**: Automatically saves the best model during training
- **Mixed Precision Training**: AMP for faster GPU training
- **Early Stopping**: Prevents overfitting
- **Comprehensive Evaluation**: Classification reports and confusion matrices

## Installation

1. Install required packages:
```bash
pip install torch torchvision transformers datasets pillow numpy matplotlib seaborn scikit-learn tqdm
```

## Usage

### Run Training

Simply run the main script:
```bash
python main.py
```

The script will:
1. Load and balance the SIDA dataset
2. Create the model
3. Train the model (saves best model automatically)
4. Evaluate on test set
5. Generate visualizations

### Output Files

- `best_deepfake_model.pth` - Best model checkpoint (saved automatically)
- `model_info.json` - Model architecture information
- `training_history.png` - Training curves
- `confusion_matrix.png` - Confusion matrix visualization

## Configuration

Edit `config.py` to adjust:
- Dataset targets (TRAIN_TARGET, VAL_TARGET, TEST_TARGET)
- Training parameters (NUM_EPOCHS, LEARNING_RATE, etc.)
- Model parameters (DROPOUT_RATE, etc.)
- File paths

## Model Architecture

- Multi-scale feature extraction
- Channel Attention (CBAM)
- Spatial Attention (CBAM)
- Residual connections
- Depthwise separable convolutions
- Dropout regularization

## Training Features

- Mixed precision training (AMP) for GPU
- Gradient clipping
- Learning rate scheduling
- Early stopping
- Automatic best model saving

## Requirements

- Python 3.7+
- PyTorch 1.8+
- CUDA (optional, for GPU training)
- See installation section for full list

## Notes

- The model automatically uses GPU if available
- Dataset is loaded in streaming mode to save memory
- Best model is saved automatically when validation accuracy improves
- Training stops early if target accuracy (94%) is reached

