"""
Extract metrics from model checkpoints
"""
import torch
import os
from pathlib import Path

def load_checkpoint_metrics(checkpoint_path):
    """Load checkpoint and extract any stored metrics"""
    try:
        ckpt = torch.load(checkpoint_path, map_location='cpu')
        metrics = {}
        
        # Check for common metric keys
        if 'epoch' in ckpt:
            metrics['epoch'] = ckpt['epoch']
        if 'best_auc' in ckpt:
            metrics['best_auc'] = ckpt['best_auc']
        if 'val_auc' in ckpt:
            metrics['val_auc'] = ckpt['val_auc']
        if 'metrics' in ckpt:
            metrics.update(ckpt['metrics'])
        if 'val_metrics' in ckpt:
            metrics.update(ckpt['val_metrics'])
        
        return metrics, ckpt.keys()
    except Exception as e:
        return None, str(e)

# Check both models
base_path = Path(__file__).parent / 'logs'

print("=" * 60)
print("Fast Balanced Model Metrics")
print("=" * 60)
fast_path = base_path / 'fast_balanced' / 'best.pth'
if fast_path.exists():
    metrics, keys = load_checkpoint_metrics(fast_path)
    print(f"Checkpoint keys: {list(keys)}")
    if metrics:
        print(f"Metrics found: {metrics}")
    else:
        print("No metrics found in checkpoint")
else:
    print(f"Checkpoint not found: {fast_path}")

print("\n" + "=" * 60)
print("Hybrid Model Metrics")
print("=" * 60)
hybrid_path = base_path / 'hybrid_run' / 'best.pth'
if hybrid_path.exists():
    metrics, keys = load_checkpoint_metrics(hybrid_path)
    print(f"Checkpoint keys: {list(keys)}")
    if metrics:
        print(f"Metrics found: {metrics}")
    else:
        print("No metrics found in checkpoint")
else:
    print(f"Checkpoint not found: {hybrid_path}")

