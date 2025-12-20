import random, os, math
import numpy as np
import torch
from sklearn.metrics import roc_auc_score, f1_score, precision_recall_fscore_support

def seed_everything(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    os.environ['PYTHONHASHSEED'] = str(seed)

def compute_auc(y_true, y_scores):
    try:
        return float(roc_auc_score(y_true, y_scores))
    except Exception:
        return 0.0

def binary_metrics(y_true, y_prob, thr=0.5):
    y_pred = (np.array(y_prob) >= thr).astype(int)
    p, r, f1, _ = precision_recall_fscore_support(y_true, y_pred, average='binary', zero_division=0)
    auc = compute_auc(y_true, y_prob)
    return {'auc': auc, 'precision': float(p), 'recall': float(r), 'f1': float(f1)}

# simple linear warmup scheduler helper (step-based)
def linear_warmup_lr(base_lr, step, warmup_steps):
    if warmup_steps <= 0:
        return base_lr
    if step >= warmup_steps:
        return base_lr
    return base_lr * float(step) / float(max(1, warmup_steps))
