# src/train.py
import os, time, math, copy
import torch
import torch.nn as nn
import torch.nn.functional as F
import torch.optim as optim
from torch.utils.data import DataLoader
from tqdm import tqdm
import argparse
from dataset import VideoFrameFolderDataset
from model import DualStreamEffTrans, HybridEffNetViT
from utils import compute_auc, binary_metrics, seed_everything, linear_warmup_lr
from sklearn.metrics import roc_auc_score
import numpy as np


class BinaryFocalLoss(nn.Module):
    def __init__(self, gamma=2.0, alpha=0.25, reduction='mean'):
        super().__init__()
        self.gamma = gamma
        self.alpha = alpha
        self.reduction = reduction

    def forward(self, logits, targets):
        targets = targets.float()
        bce = F.binary_cross_entropy_with_logits(logits, targets, reduction='none')
        prob = torch.sigmoid(logits)
        p_t = prob * targets + (1 - prob) * (1 - targets)
        focal_factor = (1 - p_t) ** self.gamma
        if self.alpha is not None:
            alpha_factor = targets * self.alpha + (1 - targets) * (1 - self.alpha)
            focal_factor = alpha_factor * focal_factor
        loss = focal_factor * bce
        if self.reduction == 'mean':
            return loss.mean()
        if self.reduction == 'sum':
            return loss.sum()
        return loss


class ModelEMA:
    def __init__(self, model, decay=0.999):
        self.decay = decay
        self.ema_model = copy.deepcopy(model)
        self.ema_model.eval()
        for p in self.ema_model.parameters():
            p.requires_grad_(False)

    def update(self, model):
        with torch.no_grad():
            ema_state = self.ema_model.state_dict()
            model_state = model.state_dict()
            for k, v in ema_state.items():
                ema_state[k].copy_(ema_state[k] * self.decay + model_state[k].detach() * (1.0 - self.decay))

    def to(self, device):
        self.ema_model.to(device)

    def state_dict(self):
        return self.ema_model.state_dict()

def train_one_epoch(model, loader, opt, scaler, device, accum_steps=1, crit=None,
                    step_count=0, warmup_steps=0, base_lr=1e-4, grad_clip=0.0, ema=None):
    model.train()
    running_loss=0.0
    n=0
    for i, (seq, flow, label) in enumerate(tqdm(loader, desc='train')):
        seq = seq.to(device)  # (B, T, C, H, W)
        flow = flow.to(device)
        label = label.to(device).float()
        with torch.amp.autocast(device_type='cuda', enabled=(scaler is not None)):
            logits = model(seq, flow)
            loss = crit(logits, label) / accum_steps
        if scaler:
            scaler.scale(loss).backward()
        else:
            loss.backward()
        if (i+1) % accum_steps == 0:
            if scaler:
                # warmup LR update embedded (simple)
                if step_count < warmup_steps:
                    lr_scale = linear_warmup_lr(base_lr, step_count, warmup_steps) / base_lr
                    for g in opt.param_groups:
                        g['lr'] = g['lr'] * lr_scale
                if grad_clip > 0:
                    scaler.unscale_(opt)
                    torch.nn.utils.clip_grad_norm_(model.parameters(), grad_clip)
                scaler.step(opt)
                scaler.update()
            else:
                if grad_clip > 0:
                    torch.nn.utils.clip_grad_norm_(model.parameters(), grad_clip)
                opt.step()
            if ema is not None:
                ema.update(model)
            opt.zero_grad(set_to_none=True)  # More memory efficient
            step_count += 1
            
            # Periodic memory cleanup
            if step_count % 50 == 0 and torch.cuda.is_available():
                torch.cuda.empty_cache()
        
        running_loss += loss.item() * seq.size(0) * accum_steps
        n += seq.size(0)
    return running_loss / max(1, n), step_count

def evaluate(model, loader, device, tta=1):
    model.eval()
    ys=[]; preds=[]
    with torch.no_grad():
        for seq, flow, label in tqdm(loader, desc='eval'):
            seq = seq.to(device)
            flow = flow.to(device)
            label = label.numpy().tolist()
            # TTA: optionally do simple flips
            probs = []
            for _ in range(tta):
                logits = model(seq, flow)
                prob = torch.sigmoid(logits).cpu().numpy()
                probs.append(prob)
            prob_mean = np.mean(probs, axis=0)
            preds.extend(prob_mean.tolist())
            ys.extend(label)
    auc = compute_auc(ys, preds)
    metrics = binary_metrics(ys, preds)
    return auc, ys, preds, metrics

def main(args):
    seed_everything(args.seed)
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    train_ds = VideoFrameFolderDataset(args.data_root, split='train', seq_len=args.seq_len, flow_enabled=args.flow)
    val_ds = VideoFrameFolderDataset(args.data_root, split='val', seq_len=args.seq_len, flow_enabled=args.flow)
    
    # Calculate class weights for balancing
    train_labels = [label for _, label in train_ds.items]
    n_real = sum(1 for l in train_labels if l == 0)
    n_fake = sum(1 for l in train_labels if l == 1)
    total = len(train_labels)
    
    print(f"Training set: {n_real} real, {n_fake} fake (total: {total})")
    print(f"Validation set: {len(val_ds)} samples")
    
    # Use weighted sampler if class imbalance is significant
    if n_real > 0 and n_fake > 0:
        class_weights = torch.tensor([total / (2 * n_real), total / (2 * n_fake)])
        sample_weights = [class_weights[int(label)] for _, label in train_ds.items]
        sampler = torch.utils.data.WeightedRandomSampler(sample_weights, len(sample_weights), replacement=True)
        train_loader = DataLoader(train_ds, batch_size=args.batch_size, sampler=sampler, num_workers=2, pin_memory=True)
    else:
        train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, num_workers=2, pin_memory=True)
    
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, num_workers=2, pin_memory=True)

    # Choose model architecture
    if args.model_type == 'hybrid':
        model = HybridEffNetViT(
            frame_dim=args.frame_dim,
            vit_embed_dim=args.vit_embed_dim,
            vit_depth=args.vit_depth,
            vit_heads=args.vit_heads,
            trans_heads=args.trans_heads,
            trans_layers=args.trans_layers,
            img_size=224,
            patch_size=args.vit_patch_size,
            pretrained_backbone=True,
            flow_enabled=args.flow,
            max_seq_len=args.seq_len + 10,
            fusion_method=args.fusion_method
        )
    else:
        model = DualStreamEffTrans(
            frame_dim=args.frame_dim,
            trans_heads=args.trans_heads,
            trans_layers=args.trans_layers,
            pretrained_backbone=True,
            flow_enabled=args.flow,
            max_seq_len=args.seq_len + 10,
            use_checkpoint=args.use_checkpoint
        )
    model = model.to(device)
    
    # Clear cache after model creation
    if torch.cuda.is_available():
        torch.cuda.empty_cache()

    # freeze backbone initially
    for name, p in model.named_parameters():
        if args.freeze_backbone:
            if 'effnet_encoder.backbone' in name or 'rgb_enc.backbone' in name:
                p.requires_grad = False

    # Calculate pos_weight for class balancing
    if args.pos_weight is None and n_real > 0 and n_fake > 0:
        pos_weight = torch.tensor([n_real / n_fake], device=device)
        print(f"Auto-calculated pos_weight: {pos_weight.item():.2f}")
    else:
        pos_weight = torch.tensor([args.pos_weight], device=device) if args.pos_weight else None
    
    if args.loss == 'focal':
        criterion = BinaryFocalLoss(gamma=args.focal_gamma, alpha=args.focal_alpha)
    else:
        criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)
    
    # Better optimizer settings
    optimizer = optim.AdamW(filter(lambda p: p.requires_grad, model.parameters()), 
                            lr=args.lr, weight_decay=args.weight_decay, betas=(0.9, 0.999))
    
    # Use cosine annealing with warm restarts for better convergence
    scheduler = optim.lr_scheduler.CosineAnnealingWarmRestarts(optimizer, T_0=args.epochs//3, T_mult=2, eta_min=args.lr*0.01)
    
    scaler = torch.amp.GradScaler('cuda', enabled=args.use_amp and torch.cuda.is_available())
    ema = ModelEMA(model, decay=args.ema_decay) if args.ema_decay < 1.0 else None
    if ema is not None:
        ema.to(device)

    best_auc = 0.0
    global_step = 0
    os.makedirs(args.out_dir, exist_ok=True)
    for epoch in range(1, args.epochs+1):
        # staged unfreeze
        if epoch == args.unfreeze_epoch:
            print(f"Unfreezing backbone at epoch {epoch}")
            # Clear cache before unfreezing to free up memory
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            
            for name, p in model.named_parameters():
                if 'effnet_encoder.backbone' in name or 'rgb_enc.backbone' in name:
                    p.requires_grad = True
            
            # Clear cache again after unfreezing
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            
            # Reduce batch size when unfreezing to save memory
            # Recreate data loaders with smaller batch size if needed
            if args.reduce_batch_on_unfreeze:
                new_batch_size = max(1, args.batch_size // 2)
                print(f"Reducing batch size from {args.batch_size} to {new_batch_size} after unfreezing")
                if n_real > 0 and n_fake > 0:
                    train_loader = DataLoader(train_ds, batch_size=new_batch_size, sampler=sampler, num_workers=2, pin_memory=True)
                else:
                    train_loader = DataLoader(train_ds, batch_size=new_batch_size, shuffle=True, num_workers=2, pin_memory=True)
                val_loader = DataLoader(val_ds, batch_size=new_batch_size, shuffle=False, num_workers=2, pin_memory=True)
            
            # recreate optimizer to include new params with lower LR for fine-tuning
            optimizer = optim.AdamW(filter(lambda p: p.requires_grad, model.parameters()), 
                                    lr=args.lr*0.1, weight_decay=args.weight_decay, betas=(0.9, 0.999))
            scheduler = optim.lr_scheduler.CosineAnnealingWarmRestarts(optimizer, T_0=(args.epochs - epoch + 1)//3, T_mult=2, eta_min=args.lr*0.001)
            # Update EMA model with new parameters
            if ema is not None:
                ema = ModelEMA(model, decay=args.ema_decay)
                ema.to(device)

        train_loss, global_step = train_one_epoch(model, train_loader, optimizer, scaler, device,
                                                  accum_steps=args.accum_steps, crit=criterion,
                                                  step_count=global_step, warmup_steps=args.warmup_steps,
                                                  base_lr=args.lr, grad_clip=args.grad_clip, ema=ema)
        eval_model = ema.ema_model if ema is not None else model
        val_auc, ys, preds, metrics = evaluate(eval_model, val_loader, device, tta=args.tta)
        scheduler.step()
        current_lr = optimizer.param_groups[0]['lr']
        print(f"Epoch {epoch}/{args.epochs} train_loss={train_loss:.4f} val_auc={val_auc:.4f} "
              f"val_f1={metrics['f1']:.4f} val_precision={metrics['precision']:.4f} "
              f"val_recall={metrics['recall']:.4f} lr={current_lr:.2e}")
        # save best & periodic saves
        if val_auc > best_auc:
            best_auc = val_auc
            torch.save({
                'epoch': epoch,
                'model_state': model.state_dict(),
                'ema_state': ema.state_dict() if ema is not None else None,
                'optim_state': optimizer.state_dict(),
                'best_auc': best_auc,
                'val_auc': val_auc,
                'val_metrics': metrics,
                'metrics': {
                    'auc': val_auc,
                    'f1': metrics['f1'],
                    'precision': metrics['precision'],
                    'recall': metrics['recall']
                }
            }, os.path.join(args.out_dir, 'best.pth'))
        if epoch % args.save_every == 0:
            torch.save({
                'epoch': epoch,
                'model_state': model.state_dict(),
                'ema_state': ema.state_dict() if ema is not None else None,
                'optim_state': optimizer.state_dict()
            }, os.path.join(args.out_dir, f'ckpt_epoch{epoch}.pth'))

    print("Training complete. Best val AUC:", best_auc)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument('--data_root', default='data/dataset', type=str)
    parser.add_argument('--out_dir', default='logs/exp', type=str)
    parser.add_argument('--seq_len', default=32, type=int)
    parser.add_argument('--batch_size', default=8, type=int, help='Increase if you have more GPU memory')
    parser.add_argument('--epochs', default=50, type=int)
    parser.add_argument('--lr', default=3e-4, type=float, help='Learning rate (reduced from 1e-4 for better stability)')
    parser.add_argument('--frame_dim', default=512, type=int)
    parser.add_argument('--trans_heads', default=8, type=int)
    parser.add_argument('--trans_layers', default=4, type=int)
    parser.add_argument('--use_amp', action='store_true', help='Enable Automatic Mixed Precision for faster training')
    parser.add_argument('--accum_steps', default=1, type=int)
    parser.add_argument('--freeze_backbone', action='store_true')
    parser.add_argument('--unfreeze_epoch', default=6, type=int)
    parser.add_argument('--warmup_steps', default=100, type=int)
    parser.add_argument('--save_every', default=5, type=int)
    parser.add_argument('--seed', default=42, type=int)
    parser.add_argument('--flow', action='store_true')
    parser.add_argument('--tta', default=1, type=int)
    parser.add_argument('--pos_weight', default=None, type=float)
    parser.add_argument('--loss', default='bce', choices=['bce', 'focal'])
    parser.add_argument('--focal_gamma', default=2.0, type=float)
    parser.add_argument('--focal_alpha', default=0.25, type=float)
    parser.add_argument('--grad_clip', default=1.0, type=float, help='Gradient clipping norm (0 to disable)')
    parser.add_argument('--ema_decay', default=0.999, type=float, help='Set >=1.0 to disable EMA')
    parser.add_argument('--weight_decay', default=1e-4, type=float, help='Weight decay for optimizer')
    parser.add_argument('--model_type', default='dual', choices=['dual', 'hybrid'], help='Model architecture: dual (EfficientNet+Transformer) or hybrid (EfficientNet+ViT+Transformer)')
    parser.add_argument('--vit_embed_dim', default=384, type=int, help='ViT embedding dimension')
    parser.add_argument('--vit_depth', default=6, type=int, help='ViT transformer depth')
    parser.add_argument('--vit_heads', default=8, type=int, help='ViT attention heads')
    parser.add_argument('--vit_patch_size', default=16, type=int, help='ViT patch size')
    parser.add_argument('--fusion_method', default='concat', choices=['concat', 'add', 'weighted'], help='Feature fusion method for hybrid model')
    parser.add_argument('--reduce_batch_on_unfreeze', action='store_true', help='Reduce batch size by half when unfreezing backbone to save memory')
    parser.add_argument('--use_checkpoint', action='store_true', help='Use gradient checkpointing to save memory (slower but uses less GPU memory)')
    args = parser.parse_args()
    main(args)
