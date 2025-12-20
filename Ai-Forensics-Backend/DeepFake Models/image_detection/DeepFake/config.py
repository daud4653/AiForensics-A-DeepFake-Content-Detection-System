"""
Configuration file for DeepFake Detection Model
"""
import torch

# Model Configuration
NUM_CLASSES = 2
DROPOUT_RATE = 0.6  # Increased to prevent overfitting
# Using hybrid EfficientNet + ViT model (single model, no options)

# Dataset Configuration
DATASET_NAME = "saberzl/SID_Set"
TRAIN_TARGET = 5000   # 5k real + 5k fake = 10k total (reduced for memory)
VAL_TARGET = 1000     # 1k real + 1k fake = 2k total
TEST_TARGET = 1000    # 1k real + 1k fake = 2k total

# Training Configuration
NUM_EPOCHS = 50
TARGET_ACCURACY = 99.0
BATCH_SIZE = 32 if torch.cuda.is_available() else 16  # Reduced for memory
LEARNING_RATE = 1e-4  # Reduced from 1e-3 for more stable training
WEIGHT_DECAY = 1e-3  # Increased for better regularization
PATIENCE = 10  # Early stopping patience

# Data Configuration
IMAGE_SIZE = 224
NUM_WORKERS = 0 if torch.cuda.is_available() else 0
PIN_MEMORY = torch.cuda.is_available()

# Paths
BEST_MODEL_PATH = 'best_deepfake_model.pth'
MODEL_INFO_PATH = 'model_info.json'
TRAINING_HISTORY_PATH = 'training_history.png'
CONFUSION_MATRIX_PATH = 'confusion_matrix.png'

# Device
DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

