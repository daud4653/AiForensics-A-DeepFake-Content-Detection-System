# src/visualize.py
import torch
import torch.nn as nn
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from sklearn.metrics import roc_curve, auc, confusion_matrix, classification_report, precision_recall_curve
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
from torch.utils.data import DataLoader
import argparse
from model import DualStreamEffTrans, HybridEffNetViT
from dataset import VideoFrameFolderDataset

def load_model(checkpoint_path, model_type='dual', device='cuda', flow_enabled=True):
    """Load trained model from checkpoint"""
    checkpoint = torch.load(checkpoint_path, map_location=device)
    
    if model_type == 'hybrid':
        model = HybridEffNetViT(
            frame_dim=512,
            vit_embed_dim=384,
            vit_depth=6,
            vit_heads=8,
            trans_heads=8,
            trans_layers=4,
            pretrained_backbone=False,
            flow_enabled=flow_enabled,
            max_seq_len=64
        )
    else:
        model = DualStreamEffTrans(
            frame_dim=512,
            trans_heads=8,
            trans_layers=4,
            pretrained_backbone=False,
            flow_enabled=flow_enabled,
            max_seq_len=64
        )
    
    # Load state dict
    if 'ema_state' in checkpoint and checkpoint['ema_state'] is not None:
        model.load_state_dict(checkpoint['ema_state'])
        print("Loaded EMA model weights")
    else:
        model.load_state_dict(checkpoint['model_state'])
        print("Loaded model weights")
    
    model = model.to(device)
    model.eval()
    return model

def evaluate_model(model, loader, device):
    """Evaluate model and return predictions"""
    model.eval()
    all_labels = []
    all_probs = []
    all_preds = []
    
    with torch.no_grad():
        for seq, flow, label in loader:
            seq = seq.to(device)
            flow = flow.to(device) if flow is not None else None
            label = label.numpy()
            
            logits = model(seq, flow)
            probs = torch.sigmoid(logits).cpu().numpy()
            preds = (probs >= 0.5).astype(int)
            
            all_labels.extend(label)
            all_probs.extend(probs)
            all_preds.extend(preds)
    
    return np.array(all_labels), np.array(all_probs), np.array(all_preds)

def plot_roc_curve(y_true, y_probs, save_path):
    """Plot ROC curve"""
    fpr, tpr, thresholds = roc_curve(y_true, y_probs)
    roc_auc = auc(fpr, tpr)
    
    plt.figure(figsize=(8, 6))
    plt.plot(fpr, tpr, color='darkorange', lw=2, label=f'ROC curve (AUC = {roc_auc:.4f})')
    plt.plot([0, 1], [0, 1], color='navy', lw=2, linestyle='--', label='Random')
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel('False Positive Rate', fontsize=12)
    plt.ylabel('True Positive Rate', fontsize=12)
    plt.title('ROC Curve - Deepfake Detection', fontsize=14, fontweight='bold')
    plt.legend(loc="lower right", fontsize=11)
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"ROC curve saved to {save_path}")

def plot_confusion_matrix(y_true, y_pred, save_path):
    """Plot confusion matrix"""
    cm = confusion_matrix(y_true, y_pred)
    
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                xticklabels=['Real', 'Fake'], 
                yticklabels=['Real', 'Fake'],
                cbar_kws={'label': 'Count'})
    plt.ylabel('True Label', fontsize=12)
    plt.xlabel('Predicted Label', fontsize=12)
    plt.title('Confusion Matrix', fontsize=14, fontweight='bold')
    
    # Add accuracy text
    accuracy = (cm[0,0] + cm[1,1]) / cm.sum()
    plt.text(0.5, -0.15, f'Accuracy: {accuracy:.4f}', 
             transform=plt.gca().transAxes, ha='center', fontsize=11)
    
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Confusion matrix saved to {save_path}")

def plot_prediction_distribution(y_true, y_probs, save_path):
    """Plot distribution of predictions for real vs fake"""
    plt.figure(figsize=(10, 6))
    
    real_probs = y_probs[y_true == 0]
    fake_probs = y_probs[y_true == 1]
    
    plt.hist(real_probs, bins=50, alpha=0.7, label='Real Videos', color='green', edgecolor='black')
    plt.hist(fake_probs, bins=50, alpha=0.7, label='Fake Videos', color='red', edgecolor='black')
    plt.axvline(x=0.5, color='black', linestyle='--', linewidth=2, label='Decision Threshold (0.5)')
    plt.xlabel('Predicted Probability (Fake)', fontsize=12)
    plt.ylabel('Frequency', fontsize=12)
    plt.title('Prediction Probability Distribution', fontsize=14, fontweight='bold')
    plt.legend(fontsize=11)
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(save_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Prediction distribution saved to {save_path}")

def plot_metrics_summary(y_true, y_probs, y_pred, save_path):
    """Create a summary plot with multiple metrics"""
    # Calculate metrics
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred)
    recall = recall_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred)
    roc_auc = roc_auc_score(y_true, y_probs)
    
    # Precision-Recall curve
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
    print(f"Metrics summary saved to {save_path}")

def main():
    parser = argparse.ArgumentParser(description='Visualize model performance')
    parser.add_argument('--checkpoint', type=str, required=True, help='Path to model checkpoint')
    parser.add_argument('--data_root', type=str, default='data/dataset', help='Path to dataset')
    parser.add_argument('--split', type=str, default='val', choices=['train', 'val', 'test'], help='Dataset split to evaluate')
    parser.add_argument('--out_dir', type=str, default='visualizations', help='Output directory for plots')
    parser.add_argument('--model_type', type=str, default='dual', choices=['dual', 'hybrid'], help='Model architecture')
    parser.add_argument('--flow', action='store_true', help='Enable optical flow')
    parser.add_argument('--seq_len', type=int, default=16, help='Sequence length')
    parser.add_argument('--batch_size', type=int, default=8, help='Batch size')
    args = parser.parse_args()
    
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    # Create output directory
    out_dir = Path(args.out_dir)
    out_dir.mkdir(exist_ok=True)
    
    # Load model
    print(f"Loading model from {args.checkpoint}...")
    model = load_model(args.checkpoint, args.model_type, device, args.flow)
    
    # Load dataset
    print(f"Loading {args.split} dataset...")
    dataset = VideoFrameFolderDataset(args.data_root, split=args.split, seq_len=args.seq_len, flow_enabled=args.flow)
    loader = DataLoader(dataset, batch_size=args.batch_size, shuffle=False, num_workers=2)
    
    # Evaluate
    print("Evaluating model...")
    y_true, y_probs, y_pred = evaluate_model(model, loader, device)
    
    # Calculate and print metrics
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred)
    recall = recall_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred)
    roc_auc = roc_auc_score(y_true, y_probs)
    
    print("\n" + "="*50)
    print("MODEL PERFORMANCE METRICS")
    print("="*50)
    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC AUC:   {roc_auc:.4f}")
    print("="*50 + "\n")
    
    # Generate visualizations
    print("Generating visualizations...")
    plot_roc_curve(y_true, y_probs, out_dir / 'roc_curve.png')
    plot_confusion_matrix(y_true, y_pred, out_dir / 'confusion_matrix.png')
    plot_prediction_distribution(y_true, y_probs, out_dir / 'prediction_distribution.png')
    plot_metrics_summary(y_true, y_probs, y_pred, out_dir / 'metrics_summary.png')
    
    print(f"\nAll visualizations saved to {out_dir}/")

if __name__ == "__main__":
    main()

