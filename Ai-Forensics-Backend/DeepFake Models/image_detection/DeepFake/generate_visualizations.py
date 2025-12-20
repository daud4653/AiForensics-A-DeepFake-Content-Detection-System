"""
Comprehensive visualization script for Image Deepfake Detection Model
Generates all figures for the research paper
"""
import torch
import torch.nn as nn
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from sklearn.metrics import (
    roc_curve, auc, confusion_matrix, classification_report,
    precision_recall_curve, accuracy_score, precision_score,
    recall_score, f1_score, roc_auc_score
)
import json
import sys
import os

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))
import config
from model import create_model
from dataset import load_and_balance_dataset, create_dataloaders
from utils import load_best_model

def load_predictions_from_checkpoint(model, test_loader, device):
    """Load model and generate predictions"""
    checkpoint = load_best_model(model, device)
    model.eval()
    
    all_labels = []
    all_probs = []
    all_preds = []
    
    with torch.no_grad():
        for images, labels in test_loader:
            images = images.to(device)
            labels = labels.to(device)
            
            outputs = model(images)
            probs = torch.softmax(outputs, dim=1)
            _, predicted = torch.max(outputs, 1)
            
            all_labels.extend(labels.cpu().numpy())
            all_probs.extend(probs[:, 1].cpu().numpy())  # Probability of fake class
            all_preds.extend(predicted.cpu().numpy())
    
    return np.array(all_labels), np.array(all_probs), np.array(all_preds)

def plot_roc_curve(y_true, y_probs, save_path):
    """Plot ROC curve"""
    fpr, tpr, thresholds = roc_curve(y_true, y_probs)
    roc_auc = auc(fpr, tpr)
    
    plt.figure(figsize=(8, 6))
    plt.plot(fpr, tpr, color='darkorange', lw=2, label=f'ROC curve (AUC = {roc_auc:.4f})')
    plt.plot([0, 1], [0, 1], color='navy', lw=2, linestyle='--', label='Random Classifier')
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel('False Positive Rate', fontsize=12)
    plt.ylabel('True Positive Rate', fontsize=12)
    plt.title('ROC Curve - Image Deepfake Detection', fontsize=14, fontweight='bold')
    plt.legend(loc="lower right", fontsize=11)
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"[OK] ROC curve saved to {save_path}")

def plot_confusion_matrix_detailed(y_true, y_pred, save_path):
    """Plot detailed confusion matrix"""
    cm = confusion_matrix(y_true, y_pred)
    
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                xticklabels=['Real', 'Fake'], 
                yticklabels=['Real', 'Fake'],
                cbar_kws={'label': 'Count'})
    plt.ylabel('True Label', fontsize=12)
    plt.xlabel('Predicted Label', fontsize=12)
    plt.title('Confusion Matrix - Image Deepfake Detection', fontsize=14, fontweight='bold')
    
    # Add accuracy text
    accuracy = accuracy_score(y_true, y_pred)
    plt.text(0.5, -0.15, f'Accuracy: {accuracy:.4f}', 
             transform=plt.gca().transAxes, ha='center', fontsize=11, fontweight='bold')
    
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"[OK] Confusion matrix saved to {save_path}")

def plot_prediction_distribution(y_true, y_probs, save_path):
    """Plot distribution of predictions"""
    plt.figure(figsize=(10, 6))
    
    real_probs = y_probs[y_true == 0]
    fake_probs = y_probs[y_true == 1]
    
    plt.hist(real_probs, bins=50, alpha=0.7, label='Real Images', color='green', edgecolor='black')
    plt.hist(fake_probs, bins=50, alpha=0.7, label='Fake Images', color='red', edgecolor='black')
    plt.axvline(x=0.5, color='black', linestyle='--', linewidth=2, label='Decision Threshold (0.5)')
    plt.xlabel('Predicted Probability (Fake)', fontsize=12)
    plt.ylabel('Frequency', fontsize=12)
    plt.title('Prediction Probability Distribution', fontsize=14, fontweight='bold')
    plt.legend(fontsize=11)
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"[OK] Prediction distribution saved to {save_path}")

def plot_precision_recall_curve(y_true, y_probs, save_path):
    """Plot Precision-Recall curve"""
    precision, recall, _ = precision_recall_curve(y_true, y_probs)
    pr_auc = auc(recall, precision)
    
    plt.figure(figsize=(8, 6))
    plt.plot(recall, precision, color='darkorange', lw=2, label=f'PR curve (AUC = {pr_auc:.4f})')
    plt.xlabel('Recall', fontsize=12)
    plt.ylabel('Precision', fontsize=12)
    plt.title('Precision-Recall Curve', fontsize=14, fontweight='bold')
    plt.legend(loc="lower left", fontsize=11)
    plt.grid(alpha=0.3)
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"[OK] Precision-Recall curve saved to {save_path}")

def plot_metrics_summary(y_true, y_probs, y_pred, save_path):
    """Create comprehensive metrics summary plot"""
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred)
    recall = recall_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred)
    roc_auc = roc_auc_score(y_true, y_probs)
    
    precision_curve, recall_curve, _ = precision_recall_curve(y_true, y_probs)
    pr_auc = auc(recall_curve, precision_curve)
    
    fig, axes = plt.subplots(1, 2, figsize=(14, 6))
    
    # Left: Metrics bar chart
    metrics_names = ['Accuracy', 'Precision', 'Recall', 'F1 Score', 'ROC AUC', 'PR AUC']
    metrics_values = [accuracy, precision, recall, f1, roc_auc, pr_auc]
    colors = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b']
    
    bars = axes[0].bar(metrics_names, metrics_values, color=colors, alpha=0.7, edgecolor='black')
    axes[0].set_ylabel('Score', fontsize=12)
    axes[0].set_title('Model Performance Metrics', fontsize=14, fontweight='bold')
    axes[0].set_ylim([0, 1.1])
    axes[0].grid(alpha=0.3, axis='y')
    
    # Add value labels on bars
    for bar, val in zip(bars, metrics_values):
        height = bar.get_height()
        axes[0].text(bar.get_x() + bar.get_width()/2., height + 0.01,
                    f'{val:.4f}', ha='center', va='bottom', fontsize=10, fontweight='bold')
    
    # Right: Precision-Recall curve
    axes[1].plot(recall_curve, precision_curve, color='darkorange', lw=2, 
                 label=f'PR curve (AUC = {pr_auc:.4f})')
    axes[1].set_xlabel('Recall', fontsize=12)
    axes[1].set_ylabel('Precision', fontsize=12)
    axes[1].set_title('Precision-Recall Curve', fontsize=14, fontweight='bold')
    axes[1].legend(loc="lower left", fontsize=11)
    axes[1].grid(alpha=0.3)
    axes[1].set_xlim([0.0, 1.0])
    axes[1].set_ylim([0.0, 1.05])
    
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"[OK] Metrics summary saved to {save_path}")

def main():
    """Main function to generate all visualizations"""
    print("="*60)
    print("Image Deepfake Detection - Visualization Generator")
    print("="*60)
    
    # Create output directory
    output_dir = Path(__file__).parent / "visualizations"
    output_dir.mkdir(exist_ok=True)
    print(f"\nOutput directory: {output_dir}")
    
    # Setup device
    device = config.DEVICE
    print(f"Using device: {device}")
    
    # Load model
    print("\nLoading model...")
    model = create_model(
        num_classes=config.NUM_CLASSES,
        dropout_rate=config.DROPOUT_RATE,
        device=device
    )
    
    # Load best checkpoint
    print("Loading best checkpoint...")
    checkpoint = load_best_model(model, device)
    
    # Load test dataset
    print("Loading test dataset...")
    balanced_dataset = load_and_balance_dataset()
    train_loader, val_loader, test_loader = create_dataloaders(balanced_dataset)
    
    if test_loader is None:
        print("Warning: No test loader available. Using validation set...")
        test_loader = val_loader
    
    # Generate predictions
    print("\nGenerating predictions...")
    y_true, y_probs, y_pred = load_predictions_from_checkpoint(model, test_loader, device)
    
    # Calculate metrics
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred)
    recall = recall_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred)
    roc_auc = roc_auc_score(y_true, y_probs)
    
    print("\n" + "="*60)
    print("MODEL PERFORMANCE METRICS")
    print("="*60)
    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC AUC:   {roc_auc:.4f}")
    print("="*60)
    
    # Generate all visualizations
    print("\nGenerating visualizations...")
    plot_roc_curve(y_true, y_probs, output_dir / 'roc_curve.png')
    plot_confusion_matrix_detailed(y_true, y_pred, output_dir / 'confusion_matrix_detailed.png')
    plot_prediction_distribution(y_true, y_probs, output_dir / 'prediction_distribution.png')
    plot_precision_recall_curve(y_true, y_probs, output_dir / 'precision_recall_curve.png')
    plot_metrics_summary(y_true, y_probs, y_pred, output_dir / 'metrics_summary.png')
    
    print(f"\n{'='*60}")
    print(f"All visualizations saved to: {output_dir}")
    print(f"{'='*60}")

if __name__ == "__main__":
    main()

