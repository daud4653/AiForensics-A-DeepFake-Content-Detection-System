"""
Debug script to verify dataset is loading correctly
Run this before training to check if data is valid
"""
import torch
from dataset import load_and_balance_dataset, create_dataloaders, DeepFakeDataset
from dataset import get_transforms
import config

def main():
    print("="*60)
    print("Dataset Debugging Script")
    print("="*60)
    
    # Load dataset
    balanced_dataset = load_and_balance_dataset()
    
    # Create dataloaders
    train_loader, val_loader, test_loader = create_dataloaders(balanced_dataset)
    
    # Check a few batches
    print("\n" + "="*60)
    print("Checking Training Batches...")
    print("="*60)
    
    if train_loader:
        for i, (images, labels) in enumerate(train_loader):
            print(f"\nBatch {i+1}:")
            print(f"  Images shape: {images.shape}")
            print(f"  Labels shape: {labels.shape}")
            print(f"  Image min: {images.min():.4f}, max: {images.max():.4f}, mean: {images.mean():.4f}")
            print(f"  Labels: {labels.tolist()[:10]}")  # First 10 labels
            print(f"  Real count: {(labels == 0).sum().item()}")
            print(f"  Fake count: {(labels == 1).sum().item()}")
            
            if i >= 2:  # Check first 3 batches
                break
    
    print("\n" + "="*60)
    print("Dataset verification complete!")
    print("="*60)
    print("\nIf you see:")
    print("  ✓ Images with reasonable min/max values (not all 0 or all same)")
    print("  ✓ Balanced labels (mix of 0s and 1s)")
    print("  ✓ No errors")
    print("\nThen the dataset is loading correctly!")
    print("If images are all zeros or all same value, there's a loading issue.")

if __name__ == "__main__":
    main()

