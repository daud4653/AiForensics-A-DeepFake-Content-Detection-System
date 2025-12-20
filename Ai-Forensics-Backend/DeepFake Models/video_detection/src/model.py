# src/model.py
import torch
import torch.nn as nn
import timm
import math

class FrameEncoderEfficient(nn.Module):
    def __init__(self, model_name='tf_efficientnet_b4', pretrained=True, out_dim=512, use_checkpoint=False):
        super().__init__()
        self.backbone = timm.create_model(model_name, pretrained=pretrained, num_classes=0, global_pool='avg')
        feat_dim = self.backbone.num_features
        self.proj = nn.Linear(feat_dim, out_dim)
        self.use_checkpoint = use_checkpoint

    def forward(self, x):
        # x: (B*T, C, H, W)
        if self.use_checkpoint and self.training:
            feat = torch.utils.checkpoint.checkpoint(self.backbone, x, use_reentrant=False)
        else:
            feat = self.backbone(x)
        out = self.proj(feat)
        return out

class FlowEncoderSmall(nn.Module):
    def __init__(self, out_dim=512):
        super().__init__()
        # small conv stack to encode 2-channel flow -> out_dim
        self.net = nn.Sequential(
            nn.Conv2d(2, 32, kernel_size=7, stride=2, padding=3), nn.ReLU(),
            nn.Conv2d(32, 64, kernel_size=5, stride=2, padding=2), nn.ReLU(),
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Linear(64, out_dim),
        )

    def forward(self, x):
        # x: (B*T, 2, H, W)
        return self.net(x)

class TemporalTransformer(nn.Module):
    def __init__(self, dim=512, nhead=8, num_layers=4, dim_feedforward=2048, dropout=0.1, max_seq_len=64):
        super().__init__()
        layer = nn.TransformerEncoderLayer(d_model=dim, nhead=nhead, dim_feedforward=dim_feedforward, dropout=dropout, batch_first=True)
        self.transformer = nn.TransformerEncoder(layer, num_layers=num_layers)
        self.cls_token = nn.Parameter(torch.randn(1, 1, dim))
        # Fixed positional encoding - register as buffer so it's part of state_dict
        self.register_buffer('pos_emb', self._create_pos_encoding(max_seq_len + 1, dim))
        self.max_seq_len = max_seq_len

    def _create_pos_encoding(self, seq_len, dim):
        """Create sinusoidal positional encoding"""
        pe = torch.zeros(seq_len, dim)
        position = torch.arange(0, seq_len, dtype=torch.float).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, dim, 2).float() * (-math.log(10000.0) / dim))
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        return pe.unsqueeze(0)  # (1, seq_len, dim)

    def forward(self, x):
        B, T, D = x.shape
        device = x.device
        
        # Ensure we don't exceed max sequence length
        if T + 1 > self.max_seq_len:
            # Truncate if necessary
            x = x[:, :self.max_seq_len - 1, :]
            T = x.shape[1]
        
        cls = self.cls_token.expand(B, -1, -1)
        x = torch.cat([cls, x], dim=1)  # (B, T+1, D)
        
        # Add positional encoding
        pos_emb = self.pos_emb[:, :T+1, :].to(device)
        x = x + pos_emb
        
        out = self.transformer(x)
        return out[:, 0, :]  # Return CLS token

class DualStreamEffTrans(nn.Module):
    def __init__(self, frame_dim=512, trans_heads=8, trans_layers=4, pretrained_backbone=True, flow_enabled=True, max_seq_len=64, use_checkpoint=False):
        super().__init__()
        self.flow_enabled = flow_enabled
        self.rgb_enc = FrameEncoderEfficient(pretrained=pretrained_backbone, out_dim=frame_dim, use_checkpoint=use_checkpoint)
        if flow_enabled:
            self.flow_enc = FlowEncoderSmall(out_dim=frame_dim)
        self.fusion_proj = nn.Linear(frame_dim * (2 if flow_enabled else 1), frame_dim)
        self.temporal = TemporalTransformer(dim=frame_dim, nhead=trans_heads, num_layers=trans_layers, dim_feedforward=frame_dim*4, max_seq_len=max_seq_len)
        self.classifier = nn.Sequential(
            nn.Linear(frame_dim, frame_dim//2),
            nn.LayerNorm(frame_dim//2),
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(frame_dim//2, frame_dim//4),
            nn.LayerNorm(frame_dim//4),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(frame_dim//4, 1)
        )

    def forward(self, frames, flows=None):
        # frames: (B, T, C, H, W), flows: (B, T, 2, H, W)
        B, T, C, H, W = frames.shape
        frames = frames.view(B*T, C, H, W)
        rgb_feat = self.rgb_enc(frames)  # (B*T, D)
        if self.flow_enabled:
            flows = flows.view(B*T, 2, H, W)
            flow_feat = self.flow_enc(flows)
            feat = torch.cat([rgb_feat, flow_feat], dim=1)
        else:
            feat = rgb_feat
        feat = self.fusion_proj(feat)  # (B*T, D)
        feat = feat.view(B, T, -1)
        tfeat = self.temporal(feat)    # (B, D)
        logits = self.classifier(tfeat).squeeze(1)
        return logits


class VisionTransformerEncoder(nn.Module):
    """Vision Transformer for spatial patch-level attention"""
    def __init__(self, img_size=224, patch_size=16, in_channels=3, embed_dim=512, 
                 depth=6, num_heads=8, mlp_ratio=4.0, dropout=0.1):
        super().__init__()
        self.img_size = img_size
        self.patch_size = patch_size
        self.num_patches = (img_size // patch_size) ** 2
        self.embed_dim = embed_dim
        
        # Patch embedding
        self.patch_embed = nn.Conv2d(in_channels, embed_dim, kernel_size=patch_size, stride=patch_size)
        
        # Positional embedding
        self.pos_embed = nn.Parameter(torch.zeros(1, self.num_patches + 1, embed_dim))
        self.cls_token = nn.Parameter(torch.zeros(1, 1, embed_dim))
        
        # Transformer blocks
        self.blocks = nn.ModuleList([
            nn.TransformerEncoderLayer(
                d_model=embed_dim,
                nhead=num_heads,
                dim_feedforward=int(embed_dim * mlp_ratio),
                dropout=dropout,
                batch_first=True,
                activation='gelu'
            ) for _ in range(depth)
        ])
        
        self.norm = nn.LayerNorm(embed_dim)
        self.dropout = nn.Dropout(dropout)
        
        # Initialize weights
        nn.init.trunc_normal_(self.pos_embed, std=0.02)
        nn.init.trunc_normal_(self.cls_token, std=0.02)
    
    def forward(self, x):
        # x: (B*T, C, H, W) or (B, T, C, H, W)
        if x.dim() == 5:
            B, T, C, H, W = x.shape
            x = x.view(B * T, C, H, W)
            reshape_back = True
        else:
            reshape_back = False
        
        # Patch embedding
        x = self.patch_embed(x)  # (B*T, embed_dim, H', W')
        B_T, D, H_p, W_p = x.shape
        x = x.flatten(2).transpose(1, 2)  # (B*T, num_patches, embed_dim)
        
        # Add CLS token
        cls_tokens = self.cls_token.expand(B_T, -1, -1)
        x = torch.cat([cls_tokens, x], dim=1)  # (B*T, num_patches+1, embed_dim)
        
        # Add positional embedding
        x = x + self.pos_embed
        
        # Apply transformer blocks
        for block in self.blocks:
            x = block(x)
        
        x = self.norm(x)
        
        # Extract CLS token
        cls_feat = x[:, 0]  # (B*T, embed_dim)
        
        if reshape_back:
            cls_feat = cls_feat.view(B, T, -1)
        
        return cls_feat


class HybridEffNetViT(nn.Module):
    """
    Hybrid model combining EfficientNet B4 and Vision Transformer
    - EfficientNet B4: Global frame-level features
    - Vision Transformer: Patch-level spatial attention
    - Temporal Transformer: Temporal modeling across frames
    """
    def __init__(self, frame_dim=512, vit_embed_dim=384, vit_depth=6, vit_heads=8,
                 trans_heads=8, trans_layers=4, img_size=224, patch_size=16,
                 pretrained_backbone=True, flow_enabled=True, max_seq_len=64,
                 fusion_method='concat'):
        super().__init__()
        self.flow_enabled = flow_enabled
        self.fusion_method = fusion_method
        
        # EfficientNet B4 for global frame features
        self.effnet_encoder = FrameEncoderEfficient(
            model_name='tf_efficientnet_b4',
            pretrained=pretrained_backbone,
            out_dim=frame_dim,
            use_checkpoint=False  # Can be enabled via args if needed
        )
        
        # Vision Transformer for patch-level spatial attention
        self.vit_encoder = VisionTransformerEncoder(
            img_size=img_size,
            patch_size=patch_size,
            embed_dim=vit_embed_dim,
            depth=vit_depth,
            num_heads=vit_heads,
            dropout=0.1
        )
        
        # Flow encoder (optional)
        if flow_enabled:
            self.flow_enc = FlowEncoderSmall(out_dim=frame_dim)
        
        # Feature fusion
        if fusion_method == 'concat':
            # Concatenate EfficientNet + ViT features
            fusion_input_dim = frame_dim + vit_embed_dim + (frame_dim if flow_enabled else 0)
            self.fusion = nn.Sequential(
                nn.Linear(fusion_input_dim, frame_dim),
                nn.LayerNorm(frame_dim),
                nn.GELU(),
                nn.Dropout(0.1)
            )
        elif fusion_method == 'add':
            # Project ViT to same dim as EfficientNet, then add
            assert frame_dim == vit_embed_dim, "For 'add' fusion, frame_dim must equal vit_embed_dim"
            self.vit_proj = nn.Linear(vit_embed_dim, frame_dim)
            fusion_input_dim = frame_dim + (frame_dim if flow_enabled else 0)
            self.fusion = nn.Sequential(
                nn.Linear(fusion_input_dim, frame_dim),
                nn.LayerNorm(frame_dim),
                nn.GELU(),
                nn.Dropout(0.1)
            )
        else:  # weighted
            # Learnable weighted combination
            self.fusion_weight = nn.Parameter(torch.tensor([0.5, 0.5]))
            self.vit_proj = nn.Linear(vit_embed_dim, frame_dim)
            fusion_input_dim = frame_dim + (frame_dim if flow_enabled else 0)
            self.fusion = nn.Sequential(
                nn.Linear(fusion_input_dim, frame_dim),
                nn.LayerNorm(frame_dim),
                nn.GELU(),
                nn.Dropout(0.1)
            )
        
        # Temporal transformer
        self.temporal = TemporalTransformer(
            dim=frame_dim,
            nhead=trans_heads,
            num_layers=trans_layers,
            dim_feedforward=frame_dim * 4,
            dropout=0.1,
            max_seq_len=max_seq_len
        )
        
        # Classifier
        self.classifier = nn.Sequential(
            nn.Linear(frame_dim, frame_dim // 2),
            nn.LayerNorm(frame_dim // 2),
            nn.GELU(),
            nn.Dropout(0.4),
            nn.Linear(frame_dim // 2, frame_dim // 4),
            nn.LayerNorm(frame_dim // 4),
            nn.GELU(),
            nn.Dropout(0.3),
            nn.Linear(frame_dim // 4, 1)
        )
    
    def forward(self, frames, flows=None):
        # frames: (B, T, C, H, W), flows: (B, T, 2, H, W)
        B, T, C, H, W = frames.shape
        
        # Reshape for per-frame processing
        frames_flat = frames.view(B * T, C, H, W)
        
        # EfficientNet B4 features (global frame-level)
        effnet_feat = self.effnet_encoder(frames_flat)  # (B*T, frame_dim)
        
        # Vision Transformer features (patch-level spatial attention)
        vit_feat = self.vit_encoder(frames)  # (B, T, vit_embed_dim)
        vit_feat = vit_feat.view(B * T, -1)  # (B*T, vit_embed_dim)
        
        # Flow features (optional)
        if self.flow_enabled and flows is not None:
            flows_flat = flows.view(B * T, 2, H, W)
            flow_feat = self.flow_enc(flows_flat)  # (B*T, frame_dim)
        else:
            flow_feat = None
        
        # Feature fusion
        if self.fusion_method == 'concat':
            if flow_feat is not None:
                fused = torch.cat([effnet_feat, vit_feat, flow_feat], dim=1)
            else:
                fused = torch.cat([effnet_feat, vit_feat], dim=1)
            fused = self.fusion(fused)
        
        elif self.fusion_method == 'add':
            vit_feat_proj = self.vit_proj(vit_feat)  # (B*T, frame_dim)
            fused = effnet_feat + vit_feat_proj
            if flow_feat is not None:
                fused = torch.cat([fused, flow_feat], dim=1)
            fused = self.fusion(fused)
        
        else:  # weighted
            vit_feat_proj = self.vit_proj(vit_feat)  # (B*T, frame_dim)
            # Weighted combination
            w1, w2 = torch.softmax(self.fusion_weight, dim=0)
            fused = w1 * effnet_feat + w2 * vit_feat_proj
            if flow_feat is not None:
                fused = torch.cat([fused, flow_feat], dim=1)
            fused = self.fusion(fused)
        
        # Reshape for temporal modeling
        fused = fused.view(B, T, -1)  # (B, T, frame_dim)
        
        # Temporal transformer
        tfeat = self.temporal(fused)  # (B, frame_dim)
        
        # Classification
        logits = self.classifier(tfeat).squeeze(1)  # (B,)
        return logits
