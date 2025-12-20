"""
Utility functions for visualization and evaluation
"""
import torch
import torch.nn as nn
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import classification_report, confusion_matrix
import json
import config


def plot_training_history(history, save_path=None):
    """Plot training history"""
    fig, axes = plt.subplots(1, 2, figsize=(15, 5))
    
    # Loss plot
    axes[0].plot(history['train_loss'], label='Train Loss', marker='o')
    axes[0].plot(history['val_loss'], label='Val Loss', marker='s')
    axes[0].set_xlabel('Epoch')
    axes[0].set_ylabel('Loss')
    axes[0].set_title('Training and Validation Loss')
    axes[0].legend()
    axes[0].grid(True)
    
    # Accuracy plot
    axes[1].plot(history['train_acc'], label='Train Acc', marker='o')
    axes[1].plot(history['val_acc'], label='Val Acc', marker='s')
    axes[1].axhline(y=config.TARGET_ACCURACY, color='r', linestyle='--', label=f'Target ({config.TARGET_ACCURACY}%)')
    axes[1].set_xlabel('Epoch')
    axes[1].set_ylabel('Accuracy (%)')
    axes[1].set_title('Training and Validation Accuracy')
    axes[1].legend()
    axes[1].grid(True)
    
    plt.tight_layout()
    
    if save_path:
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"Training history saved to {save_path}")
    
    plt.show()


def plot_confusion_matrix(y_true, y_pred, save_path=None):
    """Plot confusion matrix"""
    cm = confusion_matrix(y_true, y_pred)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                xticklabels=['Real', 'Fake'], 
                yticklabels=['Real', 'Fake'])
    plt.title('Confusion Matrix')
    plt.ylabel('True Label')
    plt.xlabel('Predicted Label')
    
    if save_path:
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"Confusion matrix saved to {save_path}")
    
    plt.show()


def save_model_info(model, best_val_acc):
    """Save model architecture information"""
    actual_model = model.module if isinstance(model, nn.DataParallel) else model
    
    model_info = {
        'architecture': 'CustomDeepFakeDetector',
        'total_parameters': sum(p.numel() for p in model.parameters()),
        'trainable_parameters': sum(p.numel() for p in model.parameters() if p.requires_grad),
        'best_val_accuracy': best_val_acc,
        'model_size_mb': sum(p.numel() * p.element_size() for p in model.parameters()) / 1024 / 1024,
        'features': [
            'Multi-scale feature extraction',
            'Channel Attention (CBAM)',
            'Spatial Attention (CBAM)',
            'Residual connections',
            'Depthwise separable convolutions',
            'Advanced data augmentation',
            'Gradient clipping',
            'Learning rate scheduling',
            'Mixed precision training (AMP)',
            'GPU acceleration',
            'Multi-GPU support (DataParallel)'
        ]
    }
    
    with open(config.MODEL_INFO_PATH, 'w') as f:
        json.dump(model_info, f, indent=2)
    
    print(f"\nModel info saved to {config.MODEL_INFO_PATH}")
    print(f"Total parameters: {model_info['total_parameters']:,}")
    print(f"Trainable parameters: {model_info['trainable_parameters']:,}")
    print(f"Model size: {model_info['model_size_mb']:.2f} MB")
    
    return model_info


def load_best_model(model, device):
    """Load the best saved model"""
    checkpoint = torch.load(config.BEST_MODEL_PATH, map_location=device)
    model_state = checkpoint['model_state_dict']
    
    # Handle DataParallel wrapper
    if isinstance(model, nn.DataParallel):
        model.module.load_state_dict(model_state)
    else:
        model.load_state_dict(model_state)
    
    print(f"Loaded best model from epoch {checkpoint['epoch']}")
    print(f"Best validation accuracy: {checkpoint['val_acc']:.2f}%")
    
    return checkpoint

