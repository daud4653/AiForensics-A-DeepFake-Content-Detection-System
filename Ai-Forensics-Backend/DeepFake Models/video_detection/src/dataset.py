# src/dataset.py

import random
from pathlib import Path
from PIL import Image
import torch
from torch.utils.data import Dataset
import torchvision.transforms as T
import numpy as np

class VideoFrameFolderDataset(Dataset):
    def __init__(self, root_dir, split='train', seq_len=32, flow_enabled=True, img_size=224):
        self.root = Path(root_dir) / split
        self.seq_len = seq_len
        self.flow_enabled = flow_enabled
        self.img_size = img_size

        # ---------------------------
        # Collect valid video folders
        # ---------------------------
        self.items = []
        for label in ['real', 'fake']:
            base = self.root / label
            if not base.exists():
                continue
            for v in base.iterdir():
                if v.is_dir():
                    frames = sorted(v.glob('frame_*.jpg'))
                    if len(frames) >= 2:  # minimum frames requirement
                        self.items.append((v, 0 if label == 'real' else 1))

        # ---------------------------
        # Image Transformation
        # ---------------------------
        if split == 'train':
            # Training: use data augmentation
            self.transform = T.Compose([
                T.Resize((int(img_size * 1.1), int(img_size * 1.1))),
                T.RandomCrop(img_size),
                T.RandomHorizontalFlip(p=0.5),
                T.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2, hue=0.1),
                T.ToTensor(),
                T.Normalize(mean=[0.485, 0.456, 0.406],
                            std=[0.229, 0.224, 0.225]),
                T.RandomErasing(p=0.1, scale=(0.02, 0.1))
            ])
        else:
            # Validation/Test: no augmentation
            self.transform = T.Compose([
                T.Resize((img_size, img_size)),
                T.ToTensor(),
                T.Normalize(mean=[0.485, 0.456, 0.406],
                            std=[0.229, 0.224, 0.225])
            ])

    def __len__(self):
        return len(self.items)

    def _sample_indices(self, n_frames):
        if n_frames >= self.seq_len:
            start = random.randint(0, n_frames - self.seq_len)
            return list(range(start, start + self.seq_len))
        else:
            repeats = (self.seq_len // n_frames) + 1
            return (list(range(n_frames)) * repeats)[:self.seq_len]

    def __getitem__(self, idx):
        vdir, label = self.items[idx]
        frames = sorted(vdir.glob("frame_*.jpg"))
        n = len(frames)
        indices = self._sample_indices(n)

        imgs = []
        flows = []

        for i in indices:
            img_path = frames[i]

            # ---------------------------
            # Load & transform frame
            # ---------------------------
            try:
                img = Image.open(img_path).convert("RGB")
            except:
                img = Image.new("RGB", (self.img_size, self.img_size))  # fallback

            img = self.transform(img)
            imgs.append(img)

            # ---------------------------
            # Load optical flow
            # ---------------------------
            if self.flow_enabled:
                flow_path = vdir / f"flow_{i:04d}.npy"
                if flow_path.exists():
                    try:
                        flow_arr = np.load(str(flow_path)).astype(np.float32)
                        flow_arr = np.clip(flow_arr, -20, 20) / 20.0
                        flow_tensor = torch.from_numpy(flow_arr).permute(2, 0, 1)

                        # Resize flow to match resized image
                        if flow_tensor.shape[1] != img.shape[1] or flow_tensor.shape[2] != img.shape[2]:
                            flow_tensor = torch.nn.functional.interpolate(
                                flow_tensor.unsqueeze(0),
                                size=(img.shape[1], img.shape[2]),
                                mode='bilinear',
                                align_corners=False
                            )[0]

                    except:
                        flow_tensor = torch.zeros((2, img.shape[1], img.shape[2]), dtype=torch.float32)
                else:
                    flow_tensor = torch.zeros((2, img.shape[1], img.shape[2]), dtype=torch.float32)

                flows.append(flow_tensor)

        seq = torch.stack(imgs)  # (T, 3, H, W)
        if self.flow_enabled:
            flow_seq = torch.stack(flows)  # (T, 2, H, W)
        else:
            flow_seq = torch.zeros((seq.size(0), 2, seq.size(2), seq.size(3)), dtype=torch.float32)

        # labels must be float for BCEWithLogitsLoss
        return seq, flow_seq, torch.tensor(float(label), dtype=torch.float32)
