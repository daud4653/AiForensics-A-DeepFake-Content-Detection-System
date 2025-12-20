"""
Main script for DeepFake Detection Model Training
"""
import torch
import torch.nn as nn
from model import create_model
from dataset import load_and_balance_dataset, create_dataloaders
from train import train_model, validate
from utils import plot_training_history, plot_confusion_matrix, save_model_info, load_best_model
from sklearn.metrics import classification_report
import config


def setup_device():
    """Setup GPU/CPU device"""
    device = config.DEVICE
    print(f'Using device: {device}')
    
    if torch.cuda.is_available():
        print(f'GPU: {torch.cuda.get_device_name(0)}')
        print(f'CUDA Version: {torch.version.cuda}')
        print(f'GPU Memory: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.2f} GB')
        # Enable cuDNN for faster training
        torch.backends.cudnn.benchmark = True
        torch.backends.cudnn.enabled = True
    else:
        print('CUDA not available. Using CPU (training will be slower).')
    
    return device


def main():
    """Main training pipeline"""
    print("="*60)
    print("Custom DeepFake Detection Model")
    print("Target Accuracy: 94-95%")
    print("="*60)
    
    # Setup device
    device = setup_device()
    
    # Load and balance dataset
    balanced_dataset = load_and_balance_dataset()
    
    # Create dataloaders
    train_loader, val_loader, test_loader = create_dataloaders(balanced_dataset)
    
    # Create model
    print("\n" + "="*60)
    print("Creating model...")
    print("="*60)
    model = create_model(
        num_classes=config.NUM_CLASSES,
        dropout_rate=config.DROPOUT_RATE,
        device=device
    )
    
    total_params = sum(p.numel() for p in model.parameters())
    trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f'\nTotal parameters: {total_params:,}')
    print(f'Trainable parameters: {trainable_params:,}')
    
    # Train model
    print("\n" + "="*60)
    print("Starting Training...")
    print("="*60)
    history, best_val_acc = train_model(model, train_loader, val_loader, device)
    
    # Plot training history
    print("\n" + "="*60)
    print("Plotting training history...")
    print("="*60)
    plot_training_history(history, save_path=config.TRAINING_HISTORY_PATH)
    
    # Load best model and evaluate
    print("\n" + "="*60)
    print("Loading best model and evaluating...")
    print("="*60)
    checkpoint = load_best_model(model, device)
    
    # Evaluate on test set
    if test_loader:
        print("\nEvaluating on test set...")
        from train import validate
        import torch.nn as nn
        
        criterion = nn.CrossEntropyLoss()
        use_amp = torch.cuda.is_available()
        scaler = torch.cuda.amp.GradScaler() if use_amp else None
        
        test_loss, test_acc, test_preds, test_labels = validate(model, test_loader, criterion, device, scaler)
        
        print(f"\n{'='*60}")
        print(f"Test Results:")
        print(f"Test Loss: {test_loss:.4f}")
        print(f"Test Accuracy: {test_acc:.2f}%")
        print(f"{'='*60}")
        
        # Classification report
        print("\nClassification Report:")
        print(classification_report(test_labels, test_preds, target_names=['Real', 'Fake']))
        
        # Confusion matrix
        plot_confusion_matrix(test_labels, test_preds, save_path=config.CONFUSION_MATRIX_PATH)
    else:
        print("No test set available. Using validation set for final evaluation.")
        from train import validate
        import torch.nn as nn
        
        criterion = nn.CrossEntropyLoss()
        use_amp = torch.cuda.is_available()
        scaler = torch.cuda.amp.GradScaler() if use_amp else None
        
        val_loss, val_acc, val_preds, val_labels = validate(model, val_loader, criterion, device, scaler)
        
        print(f"\n{'='*60}")
        print(f"Final Validation Results:")
        print(f"Validation Loss: {val_loss:.4f}")
        print(f"Validation Accuracy: {val_acc:.2f}%")
        print(f"{'='*60}")
        
        # Classification report
        print("\nClassification Report:")
        print(classification_report(val_labels, val_preds, target_names=['Real', 'Fake']))
        
        # Confusion matrix
        plot_confusion_matrix(val_labels, val_preds, save_path=config.CONFUSION_MATRIX_PATH)
    
    # Save model info
    print("\n" + "="*60)
    print("Saving model information...")
    print("="*60)
    save_model_info(model, best_val_acc)
    
    print("\n" + "="*60)
    print("Training Complete!")
    print(f"Best model saved to: {config.BEST_MODEL_PATH}")
    print("="*60)


if __name__ == "__main__":
    main()

