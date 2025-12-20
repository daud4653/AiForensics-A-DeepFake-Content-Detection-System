"""
Script to rename all figures with unique names for Overleaf upload
All figures will be renamed to have unique, descriptive names
"""
import shutil
from pathlib import Path

def rename_figures():
    """Rename all figures with unique names"""
    base_dir = Path(__file__).parent
    output_dir = base_dir / "paper_figures"
    output_dir.mkdir(exist_ok=True)
    
    print("="*60)
    print("Renaming Figures for Overleaf")
    print("="*60)
    
    # Mapping: (source_path, new_name)
    figure_mappings = [
        # Image Model
        (base_dir / "image_detection/DeepFake/training_history.png", "img_training_history.png"),
        (base_dir / "image_detection/DeepFake/confusion_matrix.png", "img_confusion_matrix.png"),
        
        # Audio Model - In-Distribution
        (base_dir / "audio_detection/visualizations/roc_curve_id.png", "audio_roc_id.png"),
        (base_dir / "audio_detection/visualizations/confusion_matrix_id.png", "audio_cm_id.png"),
        (base_dir / "audio_detection/visualizations/metrics_summary_id.png", "audio_metrics_id.png"),
        
        # Audio Model - Out-of-Distribution
        (base_dir / "audio_detection/visualizations/roc_curve_ood.png", "audio_roc_ood.png"),
        (base_dir / "audio_detection/visualizations/confusion_matrix_ood.png", "audio_cm_ood.png"),
        (base_dir / "audio_detection/visualizations/metrics_summary_ood.png", "audio_metrics_ood.png"),
        
        # Audio Model - Comparison
        (base_dir / "audio_detection/visualizations/id_vs_ood_comparison.png", "audio_id_vs_ood.png"),
        
        # Video Model - DualStreamEffTrans (Fast Balanced)
        (base_dir / "video_detection/visualizations/fast_balanced/roc_curve.png", "video_dual_roc.png"),
        (base_dir / "video_detection/visualizations/fast_balanced/confusion_matrix.png", "video_dual_cm.png"),
        (base_dir / "video_detection/visualizations/fast_balanced/metrics_summary.png", "video_dual_metrics.png"),
        (base_dir / "video_detection/visualizations/fast_balanced/prediction_distribution.png", "video_dual_dist.png"),
        
        # Video Model - HybridEffNetViT
        (base_dir / "video_detection/visualizations/hybrid/roc_curve.png", "video_hybrid_roc.png"),
        (base_dir / "video_detection/visualizations/hybrid/confusion_matrix.png", "video_hybrid_cm.png"),
        (base_dir / "video_detection/visualizations/hybrid/metrics_summary.png", "video_hybrid_metrics.png"),
        (base_dir / "video_detection/visualizations/hybrid/prediction_distribution.png", "video_hybrid_dist.png"),
    ]
    
    copied_files = []
    missing_files = []
    
    for source_path, new_name in figure_mappings:
        if source_path.exists():
            dest_path = output_dir / new_name
            shutil.copy2(source_path, dest_path)
            copied_files.append((new_name, source_path))
            print(f"[OK] Copied: {new_name}")
        else:
            missing_files.append((new_name, source_path))
            print(f"[MISSING] {new_name} - Source: {source_path}")
    
    print(f"\n{'='*60}")
    print("SUMMARY")
    print(f"{'='*60}")
    print(f"Successfully copied: {len(copied_files)} files")
    print(f"Missing files: {len(missing_files)} files")
    print(f"\nAll figures copied to: {output_dir}")
    print(f"\nFiles ready for Overleaf upload:")
    for new_name, _ in copied_files:
        print(f"  - {new_name}")
    
    if missing_files:
        print(f"\nMissing files (will need to generate or locate):")
        for new_name, source in missing_files:
            print(f"  - {new_name} (from {source})")
    
    return output_dir, copied_files

if __name__ == "__main__":
    rename_figures()

