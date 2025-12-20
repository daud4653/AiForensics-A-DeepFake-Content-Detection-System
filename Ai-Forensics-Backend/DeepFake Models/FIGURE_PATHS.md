# Figure Paths for IEEE Paper

All figure paths are relative to the LaTeX document location: `Ai-Forensics-Backend/DeepFake Models/`

## Image Model Figures

1. **Training History**
   - **Path:** `image_detection/DeepFake/training_history.png`
   - **Figure Reference:** Figure 1 (fig:image_training)
   - **Description:** Training and validation loss and accuracy curves

2. **Confusion Matrix**
   - **Path:** `image_detection/DeepFake/confusion_matrix.png`
   - **Figure Reference:** Figure 2 (fig:image_cm)
   - **Description:** Confusion matrix for image deepfake detection

## Audio Model Figures

3. **ROC Curve (In-Distribution)**
   - **Path:** `audio_detection/visualizations/roc_curve_id.png`
   - **Figure Reference:** Figure 3 (fig:audio_roc_id)
   - **Description:** ROC curve for in-distribution test set (AUC: 0.9745, EER: 0.0421)

4. **ROC Curve (Out-of-Distribution)**
   - **Path:** `audio_detection/visualizations/roc_curve_ood.png`
   - **Figure Reference:** Figure 4 (fig:audio_roc_ood)
   - **Description:** ROC curve for out-of-distribution test set (AUC: 0.8307, EER: 0.2087)

5. **ID vs OOD Comparison**
   - **Path:** `audio_detection/visualizations/id_vs_ood_comparison.png`
   - **Figure Reference:** Figure 5 (fig:audio_comparison)
   - **Description:** Performance comparison between ID and OOD evaluation

6. **Confusion Matrix (In-Distribution)**
   - **Path:** `audio_detection/visualizations/confusion_matrix_id.png`
   - **Figure Reference:** Figure 6 (fig:audio_cm_id)
   - **Description:** Confusion matrix for in-distribution test set (Accuracy: 98.35%)

7. **Metrics Summary (In-Distribution)**
   - **Path:** `audio_detection/visualizations/metrics_summary_id.png`
   - **Figure Reference:** Figure 7 (fig:audio_metrics_id)
   - **Description:** Comprehensive metrics summary for in-distribution test set

8. **Confusion Matrix (Out-of-Distribution)** [Optional]
   - **Path:** `audio_detection/visualizations/confusion_matrix_ood.png`
   - **Description:** Confusion matrix for out-of-distribution test set

9. **Metrics Summary (Out-of-Distribution)** [Optional]
   - **Path:** `audio_detection/visualizations/metrics_summary_ood.png`
   - **Description:** Comprehensive metrics summary for out-of-distribution test set

## Video Model Figures

### DualStreamEffTrans (Fast Balanced)

10. **ROC Curve**
    - **Path:** `video_detection/visualizations/fast_balanced/roc_curve.png`
    - **Figure Reference:** Figure 8 (fig:video_roc_dual)
    - **Description:** ROC curve for DualStreamEffTrans (AUC: 0.9982)

11. **Confusion Matrix**
    - **Path:** `video_detection/visualizations/fast_balanced/confusion_matrix.png`
    - **Figure Reference:** Figure 9 (fig:video_cm_dual)
    - **Description:** Confusion matrix for DualStreamEffTrans (Accuracy: 99.82%)

12. **Metrics Summary**
    - **Path:** `video_detection/visualizations/fast_balanced/metrics_summary.png`
    - **Figure Reference:** Figure 10 (fig:video_metrics_dual)
    - **Description:** Comprehensive metrics summary for DualStreamEffTrans

13. **Prediction Distribution** [Optional]
    - **Path:** `video_detection/visualizations/fast_balanced/prediction_distribution.png`
    - **Description:** Prediction probability distribution

### HybridEffNetViT

14. **ROC Curve**
    - **Path:** `video_detection/visualizations/hybrid/roc_curve.png`
    - **Figure Reference:** Figure 11 (fig:video_roc_hybrid)
    - **Description:** ROC curve for HybridEffNetViT (AUC: 0.9992)

15. **Confusion Matrix**
    - **Path:** `video_detection/visualizations/hybrid/confusion_matrix.png`
    - **Figure Reference:** Figure 12 (fig:video_cm_hybrid)
    - **Description:** Confusion matrix for HybridEffNetViT (Accuracy: 99.92%)

16. **Metrics Summary**
    - **Path:** `video_detection/visualizations/hybrid/metrics_summary.png`
    - **Figure Reference:** Figure 13 (fig:video_metrics_hybrid)
    - **Description:** Comprehensive metrics summary for HybridEffNetViT

17. **Prediction Distribution** [Optional]
    - **Path:** `video_detection/visualizations/hybrid/prediction_distribution.png`
    - **Description:** Prediction probability distribution

## Summary

**Total Figures Available:** 17 figures
- **Image Model:** 2 figures
- **Audio Model:** 7 figures (5 main + 2 optional)
- **Video Model:** 8 figures (6 main + 2 optional)

**Main Figures Used in Paper:** 13 figures
- Figures 1-2: Image model
- Figures 3-7: Audio model
- Figures 8-13: Video model

## Notes for LaTeX Compilation

1. All paths in the LaTeX file are relative to the document location
2. Ensure the `graphicx` package is included (already in the document)
3. Figures are saved at 300 DPI for publication quality
4. You may need to adjust `\textwidth` scaling if figures appear too large/small
5. Consider using `\begin{figure*}[t]` for full-width figures if needed

## Absolute Paths (for reference)

If you need absolute paths, they are:
- Base: `D:\AiForensics\Frontend\Frontend\Ai-Forensics-Backend\DeepFake Models\`
- Image: `D:\AiForensics\Frontend\Frontend\Ai-Forensics-Backend\DeepFake Models\image_detection\DeepFake\`
- Audio: `D:\AiForensics\Frontend\Frontend\Ai-Forensics-Backend\DeepFake Models\audio_detection\visualizations\`
- Video: `D:\AiForensics\Frontend\Frontend\Ai-Forensics-Backend\DeepFake Models\video_detection\visualizations\`

