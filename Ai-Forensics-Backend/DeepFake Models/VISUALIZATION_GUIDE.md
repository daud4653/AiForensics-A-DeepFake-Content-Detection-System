# Visualization Guide for Deepfake Detection Models

This guide provides information about all visualization scripts created for generating figures for the research paper.

## Prerequisites

Before running any visualization scripts, ensure you have the following dependencies installed:

```bash
pip install matplotlib seaborn scikit-learn numpy scipy
```

## Visualization Scripts Created

### 1. Image Deepfake Detection Visualizations

**Script Location:** `Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake/generate_visualizations.py`

**Output Directory:** `Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake/visualizations/`

**Generated Figures:**
- `roc_curve.png` - ROC curve with AUC score
- `confusion_matrix_detailed.png` - Detailed confusion matrix
- `prediction_distribution.png` - Distribution of prediction probabilities
- `precision_recall_curve.png` - Precision-Recall curve
- `metrics_summary.png` - Comprehensive metrics summary (bar chart + PR curve)

**To Run:**
```bash
cd "Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake"
python generate_visualizations.py
```

**Requirements:**
- Trained model checkpoint at `best_model.pth`
- Test/validation dataset accessible via `get_dataloaders()`

---

### 2. Audio Deepfake Detection Visualizations

**Script Location:** `Ai-Forensics-Backend/DeepFake Models/audio_detection/generate_visualizations.py`

**Output Directory:** `Ai-Forensics-Backend/DeepFake Models/audio_detection/visualizations/`

**Generated Figures:**
- `roc_curve_id.png` - ROC curve for In-Distribution (ID) evaluation
- `confusion_matrix_id.png` - Confusion matrix for ID evaluation
- `metrics_summary_id.png` - Metrics summary for ID evaluation
- `roc_curve_ood.png` - ROC curve for Out-of-Distribution (OOD) evaluation
- `confusion_matrix_ood.png` - Confusion matrix for OOD evaluation
- `metrics_summary_ood.png` - Metrics summary for OOD evaluation
- `id_vs_ood_comparison.png` - Comparison between ID and OOD performance

**To Run:**
```bash
cd "Ai-Forensics-Backend/DeepFake Models/audio_detection"
python generate_visualizations.py
```

**Requirements:**
- Prediction JSON files:
  - `saved/SimpleLSTM_lfcc_I/best_pred.json` (In-Distribution)
  - `saved/SimpleLSTM_lfcc_O/best_pred.json` (Out-of-Distribution)

---

### 3. Video Deepfake Detection Visualizations

**Script Location:** `Ai-Forensics-Backend/DeepFake Models/video_detection/generate_all_visualizations.py`

**Output Directory:** `Ai-Forensics-Backend/DeepFake Models/video_detection/visualizations/`

**Generated Figures (per model):**
- `DualStreamEffTrans/roc_curve.png`
- `DualStreamEffTrans/confusion_matrix.png`
- `DualStreamEffTrans/prediction_distribution.png`
- `DualStreamEffTrans/metrics_summary.png`
- `HybridEffNetViT/roc_curve.png`
- `HybridEffNetViT/confusion_matrix.png`
- `HybridEffNetViT/prediction_distribution.png`
- `HybridEffNetViT/metrics_summary.png`

**To Run:**
```bash
cd "Ai-Forensics-Backend/DeepFake Models/video_detection"
python generate_all_visualizations.py
```

**Requirements:**
- Model checkpoints:
  - `logs/fast_balanced/best.pth` (DualStreamEffTrans)
  - `logs/hybrid_run/best.pth` (HybridEffNetViT)
- Dataset at `data/dataset` (or update path in script)

---

### 4. Master Visualization Script

**Script Location:** `Ai-Forensics-Backend/DeepFake Models/generate_all_visualizations.py`

**Description:** Runs all visualization scripts sequentially

**To Run:**
```bash
cd "Ai-Forensics-Backend/DeepFake Models"
python generate_all_visualizations.py
```

---

## Existing Figures

### Image Model
- `Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake/training_history.png`
- `Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake/confusion_matrix.png`

### Video Model
- Can be generated using `src/visualise.py` script

---

## Figure Locations Summary

All generated figures will be saved in the following directories:

1. **Image Model:** 
   - `Ai-Forensics-Backend/DeepFake Models/image_detection/DeepFake/visualizations/`

2. **Audio Model:**
   - `Ai-Forensics-Backend/DeepFake Models/audio_detection/visualizations/`

3. **Video Model:**
   - `Ai-Forensics-Backend/DeepFake Models/video_detection/visualizations/DualStreamEffTrans/`
   - `Ai-Forensics-Backend/DeepFake Models/video_detection/visualizations/HybridEffNetViT/`

---

## Notes

- All scripts create their output directories automatically
- Figures are saved at 300 DPI for publication quality
- Scripts include error handling and will skip models if checkpoints are missing
- Audio visualization script works with existing JSON prediction files (no model loading required)
- Image and Video scripts require model checkpoints and datasets

---

## Troubleshooting

1. **ModuleNotFoundError for matplotlib:** Install dependencies as shown in Prerequisites
2. **Checkpoint not found:** Ensure model training has been completed and checkpoints exist
3. **Dataset not found:** Update dataset paths in the scripts or ensure datasets are in expected locations
4. **CUDA errors:** Scripts will automatically fall back to CPU if CUDA is not available

