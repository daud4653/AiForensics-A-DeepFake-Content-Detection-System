"""
Update frontend with metrics from model_metrics.json
"""
import json
from pathlib import Path

# Load metrics
metrics_path = Path(__file__).parent / 'model_metrics.json'
if metrics_path.exists():
    with open(metrics_path, 'r') as f:
        metrics = json.load(f)
    
    print("Updating frontend with metrics from model_metrics.json...\n")
    
    # Generate update code
    print("Update Frontend2/src/components/VideoUpload.jsx MODEL_STATS with:\n")
    
    if 'fast_balanced' in metrics and metrics['fast_balanced']['auc'] > 0:
        m = metrics['fast_balanced']
        print("  fast_balanced: {")
        print("    // ... other fields ...")
        print(f"    accuracyValue: '{(m.get('accuracy', m.get('auc', 0)) * 100):.2f}%',")
        print(f"    f1Score: '{m.get('f1', 0):.4f}',")
        print(f"    precision: '{m.get('precision', 0):.4f}',")
        print(f"    recall: '{m.get('recall', 0):.4f}',")
        print("  },")
    
    if 'hybrid' in metrics and metrics['hybrid']['auc'] > 0:
        m = metrics['hybrid']
        print("  hybrid: {")
        print("    // ... other fields ...")
        print(f"    accuracyValue: '{(m.get('accuracy', m.get('auc', 0)) * 100):.2f}%',")
        print(f"    f1Score: '{m.get('f1', 0):.4f}',")
        print(f"    precision: '{m.get('precision', 0):.4f}',")
        print(f"    recall: '{m.get('recall', 0):.4f}',")
        print("  }")
    
    print("\nOr provide the actual metrics and I'll update the frontend for you.")
else:
    print("model_metrics.json not found. Please create it with your actual metrics.")
    print("\nExample format:")
    print(json.dumps({
        "fast_balanced": {
            "auc": 0.942,
            "f1": 0.94,
            "precision": 0.93,
            "recall": 0.95,
            "accuracy": 0.942
        },
        "hybrid": {
            "auc": 0.968,
            "f1": 0.97,
            "precision": 0.96,
            "recall": 0.98,
            "accuracy": 0.968
        }
    }, indent=2))

