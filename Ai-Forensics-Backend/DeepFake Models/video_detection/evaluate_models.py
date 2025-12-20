"""
Evaluate models and get actual metrics
This script loads the models and evaluates them on validation/test set
"""
import sys
import torch
from pathlib import Path
import argparse

# Add src to path
sys.path.insert(0, str(Path(__file__).parent / 'src'))

from model import DualStreamEffTrans, HybridEffNetViT
from dataset import VideoFrameFolderDataset
from train import evaluate
from torch.utils.data import DataLoader

def evaluate_model(model_type='fast_balanced', data_root=None, device='cuda'):
    """Evaluate a model and return metrics"""
    if data_root is None:
        print("ERROR: --data_root required to evaluate models")
        print("Usage: python evaluate_models.py --data_root <path_to_dataset>")
        return None
    
    device = torch.device(device if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    # Load model
    base_path = Path(__file__).parent / 'logs'
    if model_type == 'fast_balanced':
        model_path = base_path / 'fast_balanced' / 'best.pth'
        model = DualStreamEffTrans(
            frame_dim=512,
            trans_heads=8,
            trans_layers=4,
            pretrained_backbone=True,
            flow_enabled=True,
            max_seq_len=64,
            use_checkpoint=False
        )
    elif model_type == 'hybrid':
        model_path = base_path / 'hybrid_run' / 'best.pth'
        model = HybridEffNetViT(
            frame_dim=512,
            vit_embed_dim=384,
            vit_depth=6,
            vit_heads=8,
            trans_heads=8,
            trans_layers=4,
            img_size=224,
            patch_size=16,
            pretrained_backbone=True,
            flow_enabled=True,
            max_seq_len=64,
            fusion_method='concat'
        )
    else:
        print(f"Unknown model type: {model_type}")
        return None
    
    if not model_path.exists():
        print(f"Model checkpoint not found: {model_path}")
        return None
    
    print(f"Loading model from: {model_path}")
    checkpoint = torch.load(model_path, map_location=device)
    
    # Load state dict
    if 'ema_state' in checkpoint and checkpoint['ema_state'] is not None:
        state_dict = checkpoint['ema_state']
    elif 'model_state' in checkpoint:
        state_dict = checkpoint['model_state']
    else:
        state_dict = checkpoint
    
    # Remove 'module.' prefix if present
    cleaned_state_dict = {}
    for k, v in state_dict.items():
        key = k.replace('module.', '') if k.startswith('module.') else k
        cleaned_state_dict[key] = v
    
    model.load_state_dict(cleaned_state_dict, strict=False)
    model = model.to(device)
    model.eval()
    
    # Load dataset
    print(f"Loading dataset from: {data_root}")
    try:
        val_ds = VideoFrameFolderDataset(data_root, split='val', seq_len=32, flow_enabled=True)
        val_loader = DataLoader(val_ds, batch_size=4, shuffle=False, num_workers=2, pin_memory=True)
        print(f"Validation set size: {len(val_ds)}")
    except Exception as e:
        print(f"Error loading dataset: {e}")
        return None
    
    # Evaluate
    print("Evaluating model...")
    auc, ys, preds, metrics = evaluate(model, val_loader, device, tta=1)
    
    results = {
        'model_type': model_type,
        'auc': auc,
        'f1': metrics['f1'],
        'precision': metrics['precision'],
        'recall': metrics['recall'],
        'epoch': checkpoint.get('epoch', 'N/A')
    }
    
    print(f"\n{'='*60}")
    print(f"{model_type.upper()} Model Results")
    print(f"{'='*60}")
    print(f"AUC: {auc:.4f}")
    print(f"F1 Score: {metrics['f1']:.4f}")
    print(f"Precision: {metrics['precision']:.4f}")
    print(f"Recall: {metrics['recall']:.4f}")
    print(f"Epoch: {checkpoint.get('epoch', 'N/A')}")
    print(f"{'='*60}\n")
    
    return results

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--data_root', type=str, help='Path to dataset root')
    parser.add_argument('--model', type=str, choices=['fast_balanced', 'hybrid', 'both'], default='both')
    parser.add_argument('--device', type=str, default='cuda')
    args = parser.parse_args()
    
    if args.model == 'both':
        evaluate_model('fast_balanced', args.data_root, args.device)
        evaluate_model('hybrid', args.data_root, args.device)
    else:
        evaluate_model(args.model, args.data_root, args.device)

