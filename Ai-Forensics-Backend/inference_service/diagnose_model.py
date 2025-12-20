"""
Diagnostic script to understand model behavior
"""
import sys
from pathlib import Path
import torch

# Add paths
video_detection_path = Path(__file__).parent.parent / 'DeepFake Models' / 'video_detection' / 'src'
sys.path.insert(0, str(video_detection_path))

from model import DualStreamEffTrans, HybridEffNetViT

print("="*60)
print("MODEL ARCHITECTURE ANALYSIS")
print("="*60)

# Check model output structure
print("\n1. Model Output Structure:")
print("   - Model outputs: logits (single value)")
print("   - Shape: (batch_size,) - single logit per sample")
print("   - Interpretation: sigmoid(logits) = probability of class 1 (FAKE)")

print("\n2. Training Setup:")
print("   - Label 0 = REAL")
print("   - Label 1 = FAKE")
print("   - Loss: BCEWithLogitsLoss")
print("   - Target for REAL: 0.0")
print("   - Target for FAKE: 1.0")

print("\n3. Expected Behavior:")
print("   - REAL video → target=0.0 → model should output LOW/NEGATIVE logits")
print("   - FAKE video → target=1.0 → model should output HIGH/POSITIVE logits")
print("   - sigmoid(negative_logits) ≈ 0.0 → prob_fake ≈ 0.0 → predicts REAL ✓")
print("   - sigmoid(positive_logits) ≈ 1.0 → prob_fake ≈ 1.0 → predicts FAKE ✓")

print("\n4. Current Inference Logic:")
print("   - probability_fake = sigmoid(logits)")
print("   - probability_real = 1 - probability_fake")
print("   - is_fake = probability_real < 0.75")
print("   - This means: if prob_real < 0.75 → FAKE, else → REAL")

print("\n5. If predictions are inverted, possible causes:")
print("   a) Model learned backwards (unlikely with proper training)")
print("   b) Interpretation is wrong (should use inverted)")
print("   c) Preprocessing mismatch (all inputs look same to model)")
print("   d) Model weights not loading correctly")

print("\n6. SOLUTION:")
print("   Test with a KNOWN fake video:")
print("   - If logits are POSITIVE → standard interpretation is correct")
print("   - If logits are NEGATIVE → use inverted interpretation")
print("   - If logits are always same → model/preprocessing issue")

print("\n" + "="*60)

