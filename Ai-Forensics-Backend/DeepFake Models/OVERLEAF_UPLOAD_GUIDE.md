# Overleaf Upload Guide

## Figure Files Ready for Upload

All figures have been renamed with unique names and copied to: **`paper_figures/`** directory

### Upload Instructions

1. **Upload the LaTeX file:**
   - File: `ieee_paper.tex`
   - Upload to your Overleaf project root

2. **Upload all figure files:**
   - Upload all 17 PNG files from `paper_figures/` directory
   - Upload them to the same directory as your `.tex` file in Overleaf

### Figure Files to Upload (17 files)

#### Image Model (2 files)
- `img_training_history.png`
- `img_confusion_matrix.png`

#### Audio Model (7 files)
- `audio_roc_id.png`
- `audio_cm_id.png`
- `audio_metrics_id.png`
- `audio_roc_ood.png`
- `audio_cm_ood.png`
- `audio_metrics_ood.png`
- `audio_id_vs_ood.png`

#### Video Model (8 files)
- `video_dual_roc.png`
- `video_dual_cm.png`
- `video_dual_metrics.png`
- `video_dual_dist.png`
- `video_hybrid_roc.png`
- `video_hybrid_cm.png`
- `video_hybrid_metrics.png`
- `video_hybrid_dist.png`

### File Locations

**Source Location (on your computer):**
```
D:\AiForensics\Frontend\Frontend\Ai-Forensics-Backend\DeepFake Models\paper_figures\
```

**In Overleaf:**
- Upload all files to the root of your project (same folder as `ieee_paper.tex`)

### Quick Upload Steps

1. Go to your Overleaf project
2. Click "Upload" button
3. Select all 17 PNG files from the `paper_figures/` folder
4. Upload them to the project root
5. The LaTeX file will automatically find them using the filenames

### Verification

After uploading, compile your LaTeX document. All figures should appear correctly. If you see any "file not found" errors, make sure:
- All PNG files are in the same directory as `ieee_paper.tex`
- File names match exactly (case-sensitive)
- No extra spaces or special characters in filenames

### Figure Reference in Paper

The paper uses these figures:
- **Figure 1:** `img_training_history.png` (Image training history)
- **Figure 2:** `img_confusion_matrix.png` (Image confusion matrix)
- **Figure 3:** `audio_roc_id.png` (Audio ROC - In-Distribution)
- **Figure 4:** `audio_roc_ood.png` (Audio ROC - Out-of-Distribution)
- **Figure 5:** `audio_id_vs_ood.png` (Audio ID vs OOD comparison)
- **Figure 6:** `audio_cm_id.png` (Audio confusion matrix - ID)
- **Figure 7:** `audio_metrics_id.png` (Audio metrics summary - ID)
- **Figure 8:** `video_dual_roc.png` (Video DualStream ROC)
- **Figure 9:** `video_hybrid_roc.png` (Video Hybrid ROC)
- **Figure 10:** `video_dual_cm.png` (Video DualStream confusion matrix)
- **Figure 11:** `video_hybrid_cm.png` (Video Hybrid confusion matrix)
- **Figure 12:** `video_dual_metrics.png` (Video DualStream metrics)
- **Figure 13:** `video_hybrid_metrics.png` (Video Hybrid metrics)

