"""
Hybrid DeepFake Detection Model: EfficientNet-B0 + Vision Transformer
Combines the best of both architectures for optimal performance
"""
import torch
import torch.nn as nn
import torch.nn.functional as F
import math
from torchvision import models


class ChannelAttention(nn.Module):
    """Channel Attention Module"""
    def __init__(self, in_channels, reduction=16):
        super(ChannelAttention, self).__init__()
        self.avg_pool = nn.AdaptiveAvgPool2d(1)
        self.max_pool = nn.AdaptiveMaxPool2d(1)
        
        self.fc = nn.Sequential(
            nn.Conv2d(in_channels, in_channels // reduction, 1, bias=False),
            nn.ReLU(),
            nn.Conv2d(in_channels // reduction, in_channels, 1, bias=False)
        )
        self.sigmoid = nn.Sigmoid()
    
    def forward(self, x):
        avg_out = self.fc(self.avg_pool(x))
        max_out = self.fc(self.max_pool(x))
        out = avg_out + max_out
        return self.sigmoid(out)


class SpatialAttention(nn.Module):
    """Spatial Attention Module"""
    def __init__(self, kernel_size=7):
        super(SpatialAttention, self).__init__()
        self.conv = nn.Conv2d(2, 1, kernel_size, padding=kernel_size//2, bias=False)
        self.sigmoid = nn.Sigmoid()
    
    def forward(self, x):
        avg_out = torch.mean(x, dim=1, keepdim=True)
        max_out, _ = torch.max(x, dim=1, keepdim=True)
        x_cat = torch.cat([avg_out, max_out], dim=1)
        out = self.conv(x_cat)
        return self.sigmoid(out)


class CBAM(nn.Module):
    """Convolutional Block Attention Module"""
    def __init__(self, in_channels, reduction=16, kernel_size=7):
        super(CBAM, self).__init__()
        self.channel_attention = ChannelAttention(in_channels, reduction)
        self.spatial_attention = SpatialAttention(kernel_size)
    
    def forward(self, x):
        x = x * self.channel_attention(x)
        x = x * self.spatial_attention(x)
        return x


class DepthwiseSeparableConv(nn.Module):
    """Depthwise Separable Convolution for efficiency"""
    def __init__(self, in_channels, out_channels, stride=1, padding=1):
        super(DepthwiseSeparableConv, self).__init__()
        self.depthwise = nn.Conv2d(in_channels, in_channels, 3, stride, padding, groups=in_channels, bias=False)
        self.pointwise = nn.Conv2d(in_channels, out_channels, 1, bias=False)
        self.bn1 = nn.BatchNorm2d(in_channels)
        self.bn2 = nn.BatchNorm2d(out_channels)
        
    def forward(self, x):
        x = F.relu(self.bn1(self.depthwise(x)))
        x = F.relu(self.bn2(self.pointwise(x)))
        return x


class ResidualBlock(nn.Module):
    """Residual Block with attention"""
    def __init__(self, in_channels, out_channels, stride=1, use_attention=True):
        super(ResidualBlock, self).__init__()
        self.conv1 = nn.Conv2d(in_channels, out_channels, 3, stride, 1, bias=False)
        self.bn1 = nn.BatchNorm2d(out_channels)
        self.conv2 = nn.Conv2d(out_channels, out_channels, 3, 1, 1, bias=False)
        self.bn2 = nn.BatchNorm2d(out_channels)
        
        self.use_attention = use_attention
        if use_attention:
            self.attention = CBAM(out_channels)
        
        self.shortcut = nn.Sequential()
        if stride != 1 or in_channels != out_channels:
            self.shortcut = nn.Sequential(
                nn.Conv2d(in_channels, out_channels, 1, stride, bias=False),
                nn.BatchNorm2d(out_channels)
            )
    
    def forward(self, x):
        residual = self.shortcut(x)
        out = F.relu(self.bn1(self.conv1(x)))
        out = self.bn2(self.conv2(out))
        if self.use_attention:
            out = self.attention(out)
        out += residual
        out = F.relu(out)
        return out


class MultiScaleFeatureExtractor(nn.Module):
    """Multi-scale feature extraction using parallel convolutions"""
    def __init__(self, in_channels, out_channels):
        super(MultiScaleFeatureExtractor, self).__init__()
        self.branch1 = nn.Sequential(
            nn.Conv2d(in_channels, out_channels // 4, 1, bias=False),
            nn.BatchNorm2d(out_channels // 4)
        )
        self.branch2 = nn.Sequential(
            nn.Conv2d(in_channels, out_channels // 4, 1, bias=False),
            nn.BatchNorm2d(out_channels // 4),
            nn.Conv2d(out_channels // 4, out_channels // 4, 3, 1, 1, bias=False),
            nn.BatchNorm2d(out_channels // 4)
        )
        self.branch3 = nn.Sequential(
            nn.Conv2d(in_channels, out_channels // 4, 1, bias=False),
            nn.BatchNorm2d(out_channels // 4),
            nn.Conv2d(out_channels // 4, out_channels // 4, 5, 1, 2, bias=False),
            nn.BatchNorm2d(out_channels // 4)
        )
        self.branch4 = nn.Sequential(
            nn.MaxPool2d(3, 1, 1),
            nn.Conv2d(in_channels, out_channels // 4, 1, bias=False),
            nn.BatchNorm2d(out_channels // 4)
        )
    
    def forward(self, x):
        branch1 = F.relu(self.branch1(x))
        branch2 = F.relu(self.branch2(x))
        branch3 = F.relu(self.branch3(x))
        branch4 = F.relu(self.branch4(x))
        return torch.cat([branch1, branch2, branch3, branch4], dim=1)


class CustomDeepFakeDetector(nn.Module):
    """Custom DeepFake Detection Model"""
    def __init__(self, num_classes=2, dropout_rate=0.5):
        super(CustomDeepFakeDetector, self).__init__()
        
        # Initial feature extraction
        self.initial_conv = nn.Sequential(
            nn.Conv2d(3, 64, 7, 2, 3, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(3, 2, 1)
        )
        
        # Multi-scale feature extraction
        self.multiscale1 = MultiScaleFeatureExtractor(64, 128)
        self.residual1 = ResidualBlock(128, 128, use_attention=True)
        
        # Layer 2
        self.layer2 = nn.Sequential(
            ResidualBlock(128, 256, stride=2, use_attention=True),
            ResidualBlock(256, 256, use_attention=True)
        )
        
        # Layer 3
        self.layer3 = nn.Sequential(
            ResidualBlock(256, 512, stride=2, use_attention=True),
            ResidualBlock(512, 512, use_attention=True)
        )
        
        # Layer 4
        self.layer4 = nn.Sequential(
            ResidualBlock(512, 1024, stride=2, use_attention=True),
            ResidualBlock(1024, 1024, use_attention=True)
        )
        
        # Global Average Pooling
        self.global_pool = nn.AdaptiveAvgPool2d(1)
        
        # Classification head with dropout
        self.classifier = nn.Sequential(
            nn.Dropout(dropout_rate),
            nn.Linear(1024, 512),
            nn.ReLU(inplace=True),
            nn.Dropout(dropout_rate),
            nn.Linear(512, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(dropout_rate / 2),
            nn.Linear(256, num_classes)
        )
        
    def forward(self, x):
        x = self.initial_conv(x)
        x = self.multiscale1(x)
        x = self.residual1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)
        x = self.global_pool(x)
        x = x.view(x.size(0), -1)
        x = self.classifier(x)
        return x


class PatchEmbedding(nn.Module):
    """Convert image to patches and embed them"""
    def __init__(self, img_size=224, patch_size=16, in_channels=3, embed_dim=768):
        super().__init__()
        self.img_size = img_size
        self.patch_size = patch_size
        self.n_patches = (img_size // patch_size) ** 2
        
        self.proj = nn.Conv2d(in_channels, embed_dim, kernel_size=patch_size, stride=patch_size)
        
    def forward(self, x):
        # x: (B, C, H, W)
        x = self.proj(x)  # (B, embed_dim, H', W')
        x = x.flatten(2)  # (B, embed_dim, H'*W')
        x = x.transpose(1, 2)  # (B, n_patches, embed_dim)
        return x


class MultiHeadSelfAttention(nn.Module):
    """Multi-Head Self Attention"""
    def __init__(self, embed_dim=768, num_heads=12, dropout=0.1):
        super().__init__()
        self.embed_dim = embed_dim
        self.num_heads = num_heads
        self.head_dim = embed_dim // num_heads
        
        assert self.head_dim * num_heads == embed_dim, "embed_dim must be divisible by num_heads"
        
        self.qkv = nn.Linear(embed_dim, embed_dim * 3)
        self.proj = nn.Linear(embed_dim, embed_dim)
        self.dropout = nn.Dropout(dropout)
        self.scale = self.head_dim ** -0.5
        
    def forward(self, x):
        B, N, C = x.shape
        
        # Generate Q, K, V
        qkv = self.qkv(x).reshape(B, N, 3, self.num_heads, self.head_dim).permute(2, 0, 3, 1, 4)
        q, k, v = qkv[0], qkv[1], qkv[2]
        
        # Attention
        attn = (q @ k.transpose(-2, -1)) * self.scale
        attn = attn.softmax(dim=-1)
        attn = self.dropout(attn)
        
        # Apply attention to values
        x = (attn @ v).transpose(1, 2).reshape(B, N, C)
        x = self.proj(x)
        x = self.dropout(x)
        
        return x


class TransformerBlock(nn.Module):
    """Transformer Encoder Block"""
    def __init__(self, embed_dim=768, num_heads=12, mlp_ratio=4.0, dropout=0.1):
        super().__init__()
        self.norm1 = nn.LayerNorm(embed_dim)
        self.attn = MultiHeadSelfAttention(embed_dim, num_heads, dropout)
        self.norm2 = nn.LayerNorm(embed_dim)
        
        mlp_hidden_dim = int(embed_dim * mlp_ratio)
        self.mlp = nn.Sequential(
            nn.Linear(embed_dim, mlp_hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(mlp_hidden_dim, embed_dim),
            nn.Dropout(dropout)
        )
        
    def forward(self, x):
        x = x + self.attn(self.norm1(x))
        x = x + self.mlp(self.norm2(x))
        return x


class VisionTransformer(nn.Module):
    """Vision Transformer for DeepFake Detection"""
    def __init__(
        self,
        img_size=224,
        patch_size=16,
        in_channels=3,
        num_classes=2,
        embed_dim=768,
        depth=12,
        num_heads=12,
        mlp_ratio=4.0,
        dropout=0.1,
        emb_dropout=0.1
    ):
        super().__init__()
        self.num_patches = (img_size // patch_size) ** 2
        
        # Patch embedding
        self.patch_embed = PatchEmbedding(img_size, patch_size, in_channels, embed_dim)
        
        # Class token
        self.cls_token = nn.Parameter(torch.randn(1, 1, embed_dim))
        
        # Position embedding
        self.pos_embed = nn.Parameter(torch.randn(1, self.num_patches + 1, embed_dim))
        self.pos_dropout = nn.Dropout(emb_dropout)
        
        # Transformer blocks
        self.blocks = nn.ModuleList([
            TransformerBlock(embed_dim, num_heads, mlp_ratio, dropout)
            for _ in range(depth)
        ])
        
        # Final norm
        self.norm = nn.LayerNorm(embed_dim)
        
        # Classification head
        self.head = nn.Sequential(
            nn.LayerNorm(embed_dim),
            nn.Dropout(dropout),
            nn.Linear(embed_dim, embed_dim // 2),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(embed_dim // 2, num_classes)
        )
        
        # Initialize weights
        self.apply(self._init_weights)
        
    def _init_weights(self, m):
        if isinstance(m, nn.Linear):
            torch.nn.init.trunc_normal_(m.weight, std=0.02)
            if m.bias is not None:
                nn.init.constant_(m.bias, 0)
        elif isinstance(m, nn.LayerNorm):
            nn.init.constant_(m.bias, 0)
            nn.init.constant_(m.weight, 1.0)
        elif isinstance(m, nn.Conv2d):
            nn.init.kaiming_normal_(m.weight, mode='fan_out', nonlinearity='relu')
    
    def forward(self, x):
        B = x.shape[0]
        
        # Patch embedding
        x = self.patch_embed(x)  # (B, n_patches, embed_dim)
        
        # Add class token
        cls_tokens = self.cls_token.expand(B, -1, -1)  # (B, 1, embed_dim)
        x = torch.cat([cls_tokens, x], dim=1)  # (B, n_patches+1, embed_dim)
        
        # Add position embedding
        x = x + self.pos_embed
        x = self.pos_dropout(x)
        
        # Transformer blocks
        for block in self.blocks:
            x = block(x)
        
        # Final norm
        x = self.norm(x)
        
        # Use class token for classification
        cls_token_final = x[:, 0]  # (B, embed_dim)
        
        # Classification
        out = self.head(cls_token_final)
        
        return out


class HybridDeepFakeDetector(nn.Module):
    """Hybrid CNN + Vision Transformer Model"""
    def __init__(self, num_classes=2, dropout_rate=0.5):
        super().__init__()
        
        # CNN Feature Extractor (lightweight)
        self.cnn_backbone = nn.Sequential(
            nn.Conv2d(3, 64, 7, 2, 3, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(3, 2, 1),
            
            ResidualBlock(64, 128, stride=2, use_attention=True),
            ResidualBlock(128, 256, stride=2, use_attention=True),
        )
        
        # Reduce feature map size for ViT
        self.feature_reduction = nn.Sequential(
            nn.Conv2d(256, 768, 1, bias=False),
            nn.BatchNorm2d(768),
            nn.ReLU(inplace=True)
        )
        
        # ViT on CNN features
        self.vit = VisionTransformer(
            img_size=56,  # After CNN downsampling
            patch_size=7,
            in_channels=768,
            num_classes=num_classes,
            embed_dim=768,
            depth=6,  # Shallower for hybrid
            num_heads=12,
            mlp_ratio=4.0,
            dropout=dropout_rate,
            emb_dropout=dropout_rate
        )
        
    def forward(self, x):
        # CNN feature extraction
        cnn_features = self.cnn_backbone(x)  # (B, 256, 56, 56)
        cnn_features = self.feature_reduction(cnn_features)  # (B, 768, 56, 56)
        
        # ViT on CNN features
        out = self.vit(cnn_features)
        
        return out


class HybridEfficientNetViT(nn.Module):
    """Hybrid Model: EfficientNet-B0 + Vision Transformer for DeepFake Detection"""
    def __init__(self, num_classes=2, dropout_rate=0.5):
        super().__init__()
        
        # EfficientNet-B0 backbone (pre-trained)
        self.efficientnet = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)
        
        # Freeze early layers, fine-tune later layers
        for param in self.efficientnet.features[:3].parameters():
            param.requires_grad = False
        
        # Extract features from EfficientNet (before classifier)
        self.effnet_features = nn.Sequential(*list(self.efficientnet.features.children()))
        
        # Get EfficientNet feature dimensions
        with torch.no_grad():
            dummy = torch.zeros(1, 3, 224, 224)
            effnet_out = self.effnet_features(dummy)
            effnet_shape = effnet_out.shape  # (1, C, H, W)
            effnet_channels = effnet_shape[1]
            effnet_size = effnet_shape[2]  # Should be 7x7 for EfficientNet-B0
        
        # Reduce EfficientNet features for ViT input
        self.feature_reduction = nn.Sequential(
            nn.Conv2d(effnet_channels, 768, 1, bias=False),
            nn.BatchNorm2d(768),
            nn.ReLU(inplace=True)
        )
        
        # Vision Transformer on EfficientNet features
        # For small feature maps, we'll use a simplified ViT
        self.vit_patch_embed = nn.Conv2d(768, 768, kernel_size=1, stride=1)
        self.vit_pos_embed = nn.Parameter(torch.randn(1, effnet_size * effnet_size + 1, 768))
        self.vit_cls_token = nn.Parameter(torch.randn(1, 1, 768))
        self.vit_blocks = nn.ModuleList([
            TransformerBlock(768, 12, 4.0, dropout_rate)
            for _ in range(4)  # 4 transformer blocks for hybrid
        ])
        self.vit_norm = nn.LayerNorm(768)
        self.vit_head = nn.Sequential(
            nn.LayerNorm(768),
            nn.Dropout(dropout_rate),
            nn.Linear(768, 256),
            nn.GELU(),
            nn.Dropout(dropout_rate),
            nn.Linear(256, num_classes)
        )
        
        # Alternative: Direct classification from EfficientNet features
        self.effnet_classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Dropout(dropout_rate),
            nn.Linear(effnet_channels, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(dropout_rate * 0.6),
            nn.Linear(256, num_classes)
        )
        
        # Fusion layer to combine ViT and EfficientNet outputs
        self.fusion = nn.Sequential(
            nn.Linear(num_classes * 2, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(dropout_rate),  # Already using dropout_rate
            nn.Linear(256, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Dropout(dropout_rate),  # Increased dropout
            nn.Linear(128, num_classes)
        )
        
    def forward(self, x):
        # EfficientNet feature extraction
        effnet_features = self.effnet_features(x)  # (B, C, H, W)
        
        # EfficientNet direct classification
        effnet_out = self.effnet_classifier(effnet_features)  # (B, num_classes)
        
        # Prepare features for ViT
        vit_features = self.feature_reduction(effnet_features)  # (B, 768, H, W)
        
        # ViT processing on feature map
        B, C, H, W = vit_features.shape
        # Flatten spatial dimensions
        vit_patches = vit_features.flatten(2).transpose(1, 2)  # (B, H*W, 768)
        
        # Add class token
        cls_tokens = self.vit_cls_token.expand(B, -1, -1)  # (B, 1, 768)
        vit_patches = torch.cat([cls_tokens, vit_patches], dim=1)  # (B, H*W+1, 768)
        
        # Add position embedding
        vit_patches = vit_patches + self.vit_pos_embed
        
        # Transformer blocks
        for block in self.vit_blocks:
            vit_patches = block(vit_patches)
        
        # Final norm
        vit_patches = self.vit_norm(vit_patches)
        
        # Use class token for classification
        vit_cls = vit_patches[:, 0]  # (B, 768)
        vit_out = self.vit_head(vit_cls)  # (B, num_classes)
        
        # Fuse both outputs
        combined = torch.cat([effnet_out, vit_out], dim=1)  # (B, num_classes*2)
        final_out = self.fusion(combined)  # (B, num_classes)
        
        return final_out


def create_model(num_classes=2, dropout_rate=0.5, device=None, model_type=None):
    """Create the hybrid EfficientNet + ViT model"""
    if device is None:
        device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    print("Creating Hybrid EfficientNet-B0 + Vision Transformer model...")
    print("Combining EfficientNet features with ViT attention for optimal performance")
    
    model = HybridEfficientNetViT(num_classes=num_classes, dropout_rate=dropout_rate)
    model = model.to(device)
    
    # Use DataParallel if multiple GPUs available
    if torch.cuda.device_count() > 1:
        print(f'Using {torch.cuda.device_count()} GPUs!')
        model = nn.DataParallel(model)
    
    return model

