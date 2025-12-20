"""
Comprehensive visualization script for Video Deepfake Detection Models
Generates all figures for both DualStreamEffTrans and HybridEffNetViT models
"""
import torch
import sys
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent / 'src'))

from visualise import (
    evaluate_model, plot_roc_curve, plot_confusion_matrix,
    plot_prediction_distribution, plot_metrics_summary
)
from dataset import VideoFrameFolderDataset
from torch.utils.data import DataLoader
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
from model import DualStreamEffTrans, HybridEffNetViT

def visualize_model(model_name, checkpoint_path, data_root, output_dir, model_type='dual', flow_enabled=True, max_seq_len=64):
    """Visualize a single model"""
    print(f"\n{'='*60}")
    print(f"Visualizing {model_name}")
    print(f"{'='*60}")
    
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    # Create model-specific output directory
    model_output_dir = Path(output_dir) / model_name
    model_output_dir.mkdir(parents=True, exist_ok=True)
    
    # Load model
    print(f"Loading model from {checkpoint_path}...")
    if not Path(checkpoint_path).exists():
        print(f"Warning: Checkpoint {checkpoint_path} not found. Skipping {model_name}.")
        return None
    
    # Load model with correct parameters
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
            max_seq_len=max_seq_len
        )
    else:
        model = DualStreamEffTrans(
            frame_dim=512,
            trans_heads=8,
            trans_layers=4,
            pretrained_backbone=False,
            flow_enabled=flow_enabled,
            max_seq_len=max_seq_len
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
    
    # Load dataset (try test first, then val)
    dataset = None
    for split in ['test', 'val']:
        try:
            seq_len = max_seq_len - 10 if max_seq_len > 10 else 16  # Estimate seq_len from max_seq_len
            dataset = VideoFrameFolderDataset(data_root, split=split, seq_len=seq_len, flow_enabled=flow_enabled)
            if len(dataset) > 0:
                print(f"Loaded {split} dataset with {len(dataset)} samples")
                break
        except:
            continue
    
    if dataset is None or len(dataset) == 0:
        print(f"Warning: Could not load dataset from {data_root}. Skipping {model_name}.")
        return None
    
    loader = DataLoader(dataset, batch_size=8, shuffle=False, num_workers=2)
    
    # Evaluate
    print("Evaluating model...")
    y_true, y_probs, y_pred = evaluate_model(model, loader, device)
    
    # Calculate metrics
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred)
    recall = recall_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred)
    roc_auc = roc_auc_score(y_true, y_probs)
    
    print("\n" + "="*50)
    print(f"{model_name.upper()} PERFORMANCE METRICS")
    print("="*50)
    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC AUC:   {roc_auc:.4f}")
    print("="*50)
    
    # Generate visualizations
    print("\nGenerating visualizations...")
    plot_roc_curve(y_true, y_probs, model_output_dir / 'roc_curve.png')
    plot_confusion_matrix(y_true, y_pred, model_output_dir / 'confusion_matrix.png')
    plot_prediction_distribution(y_true, y_probs, model_output_dir / 'prediction_distribution.png')
    plot_metrics_summary(y_true, y_probs, y_pred, model_output_dir / 'metrics_summary.png')
    
    return {
        'model_name': model_name,
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'roc_auc': roc_auc
    }

def main():
    """Main function to generate all visualizations"""
    print("="*60)
    print("Video Deepfake Detection - Comprehensive Visualization Generator")
    print("="*60)
    
    # Configuration
    base_dir = Path(__file__).parent
    logs_dir = base_dir / "logs"
    output_dir = base_dir / "visualizations"
    output_dir.mkdir(exist_ok=True)
    
    print(f"\nOutput directory: {output_dir}")
    
    # Model configurations
    models_to_visualize = [
        {
            'name': 'DualStreamEffTrans',
            'checkpoint': logs_dir / 'fast_balanced' / 'best.pth',
            'model_type': 'dual',
            'flow_enabled': False,  # Checkpoint was saved without flow
            'max_seq_len': 26  # Based on checkpoint pos_emb shape
        },
        {
            'name': 'HybridEffNetViT',
            'checkpoint': logs_dir / 'hybrid_run' / 'best.pth',
            'model_type': 'hybrid',
            'flow_enabled': False,  # Will check this checkpoint too
            'max_seq_len': 26
        }
    ]
    
    # Data root - user should specify or use default
    data_root = "data/dataset"  # Update this path if needed
    
    results = []
    
    for model_config in models_to_visualize:
        result = visualize_model(
            model_name=model_config['name'],
            checkpoint_path=model_config['checkpoint'],
            data_root=data_root,
            output_dir=output_dir,
            model_type=model_config['model_type'],
            flow_enabled=model_config['flow_enabled'],
            max_seq_len=model_config.get('max_seq_len', 26)
        )
        if result:
            results.append(result)
    
    # Print summary
    if results:
        print(f"\n{'='*60}")
        print("SUMMARY")
        print(f"{'='*60}")
        print(f"\nAll visualizations saved to: {output_dir}")
        print("\nModel Performance Summary:")
        for result in results:
            print(f"\n{result['model_name']}:")
            print(f"  Accuracy: {result['accuracy']:.4f}")
            print(f"  F1 Score: {result['f1']:.4f}")
            print(f"  ROC AUC:  {result['roc_auc']:.4f}")
        print(f"\n{'='*60}")

if __name__ == "__main__":
    main()

