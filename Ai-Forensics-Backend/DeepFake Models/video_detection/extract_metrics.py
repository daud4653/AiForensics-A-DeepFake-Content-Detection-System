"""
Extract metrics from checkpoints and generate frontend update
"""
import torch
from pathlib import Path
import json

def extract_metrics_from_checkpoint(checkpoint_path):
    """Extract metrics from checkpoint if available"""
    try:
        ckpt = torch.load(checkpoint_path, map_location='cpu')
        
        metrics = {}
        if 'metrics' in ckpt:
            metrics = ckpt['metrics']
        elif 'val_metrics' in ckpt:
            metrics = ckpt['val_metrics']
        elif 'best_auc' in ckpt or 'val_auc' in ckpt:
            metrics = {
                'auc': ckpt.get('val_auc', ckpt.get('best_auc', None)),
                'f1': ckpt.get('val_f1', None),
                'precision': ckpt.get('val_precision', None),
                'recall': ckpt.get('val_recall', None)
            }
        
        return metrics, ckpt.get('epoch', None)
    except Exception as e:
        print(f"Error loading checkpoint: {e}")
        return None, None

# Check both models
base_path = Path(__file__).parent / 'logs'
results = {}

print("Extracting metrics from checkpoints...\n")

# Fast Balanced
fast_path = base_path / 'fast_balanced' / 'best.pth'
if fast_path.exists():
    metrics, epoch = extract_metrics_from_checkpoint(fast_path)
    if metrics:
        results['fast_balanced'] = {
            'metrics': metrics,
            'epoch': epoch
        }
        print(f"Fast Balanced (epoch {epoch}):")
        print(f"  AUC: {metrics.get('auc', 'N/A')}")
        print(f"  F1: {metrics.get('f1', 'N/A')}")
        print(f"  Precision: {metrics.get('precision', 'N/A')}")
        print(f"  Recall: {metrics.get('recall', 'N/A')}")
    else:
        print("Fast Balanced: No metrics found in checkpoint")
        print("  You need to re-train or evaluate the model to get metrics")
else:
    print(f"Fast Balanced checkpoint not found: {fast_path}")

print()

# Hybrid
hybrid_path = base_path / 'hybrid_run' / 'best.pth'
if hybrid_path.exists():
    metrics, epoch = extract_metrics_from_checkpoint(hybrid_path)
    if metrics:
        results['hybrid'] = {
            'metrics': metrics,
            'epoch': epoch
        }
        print(f"Hybrid (epoch {epoch}):")
        print(f"  AUC: {metrics.get('auc', 'N/A')}")
        print(f"  F1: {metrics.get('f1', 'N/A')}")
        print(f"  Precision: {metrics.get('precision', 'N/A')}")
        print(f"  Recall: {metrics.get('recall', 'N/A')}")
    else:
        print("Hybrid: No metrics found in checkpoint")
        print("  You need to re-train or evaluate the model to get metrics")
else:
    print(f"Hybrid checkpoint not found: {hybrid_path}")

print("\n" + "="*60)
print("To update frontend with these metrics:")
print("="*60)

if results:
    print("\nUpdate Frontend2/src/components/VideoUpload.jsx with:")
    print("\nconst MODEL_STATS = {")
    
    if 'fast_balanced' in results:
        m = results['fast_balanced']['metrics']
        auc = m.get('auc', 0)
        f1 = m.get('f1', 0)
        prec = m.get('precision', 0)
        rec = m.get('recall', 0)
        print(f"  fast_balanced: {{")
        print(f"    // ... other fields ...")
        print(f"    accuracyValue: '{(auc * 100):.2f}%',")
        print(f"    f1Score: '{f1:.4f}',")
        print(f"    precision: '{prec:.4f}',")
        print(f"    recall: '{rec:.4f}',")
        print(f"  }},")
    
    if 'hybrid' in results:
        m = results['hybrid']['metrics']
        auc = m.get('auc', 0)
        f1 = m.get('f1', 0)
        prec = m.get('precision', 0)
        rec = m.get('recall', 0)
        print(f"  hybrid: {{")
        print(f"    // ... other fields ...")
        print(f"    accuracyValue: '{(auc * 100):.2f}%',")
        print(f"    f1Score: '{f1:.4f}',")
        print(f"    precision: '{prec:.4f}',")
        print(f"    recall: '{rec:.4f}',")
        print(f"  }}")
    
    print("};")
else:
    print("\nNo metrics found. To get metrics:")
    print("1. Re-train models (metrics will be saved in checkpoints)")
    print("2. Or evaluate models: python evaluate_models.py --data_root <dataset_path>")

