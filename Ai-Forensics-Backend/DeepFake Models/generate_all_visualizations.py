"""
Master script to generate all visualizations for all models
This script coordinates visualization generation across image, audio, and video models
"""
import subprocess
import sys
from pathlib import Path

def run_script(script_path, description):
    """Run a visualization script"""
    print(f"\n{'='*60}")
    print(f"Running: {description}")
    print(f"Script: {script_path}")
    print(f"{'='*60}")
    
    script_path = Path(script_path)
    if not script_path.exists():
        print(f"Warning: Script {script_path} not found. Skipping.")
        return False
    
    try:
        result = subprocess.run(
            [sys.executable, str(script_path)],
            cwd=str(script_path.parent),
            capture_output=True,
            text=True,
            timeout=300
        )
        
        if result.returncode == 0:
            print(f"[OK] Successfully completed {description}")
            if result.stdout:
                print(result.stdout)
            return True
        else:
            print(f"[ERROR] Error running {description}")
            if result.stderr:
                print(result.stderr)
            return False
    except subprocess.TimeoutExpired:
        print(f"[ERROR] Timeout running {description}")
        return False
    except Exception as e:
        print(f"[ERROR] Exception running {description}: {str(e)}")
        return False

def main():
    """Main function"""
    print("="*60)
    print("COMPREHENSIVE VISUALIZATION GENERATOR")
    print("Generating visualizations for all deepfake detection models")
    print("="*60)
    
    base_dir = Path(__file__).parent
    
    scripts = [
        {
            'path': base_dir / 'audio_detection' / 'generate_visualizations.py',
            'description': 'Audio Deepfake Detection Visualizations'
        },
        {
            'path': base_dir / 'image_detection' / 'DeepFake' / 'generate_visualizations.py',
            'description': 'Image Deepfake Detection Visualizations'
        },
        {
            'path': base_dir / 'video_detection' / 'generate_all_visualizations.py',
            'description': 'Video Deepfake Detection Visualizations'
        }
    ]
    
    results = {}
    for script_info in scripts:
        success = run_script(script_info['path'], script_info['description'])
        results[script_info['description']] = success
    
    # Print summary
    print(f"\n{'='*60}")
    print("SUMMARY")
    print(f"{'='*60}")
    
    for desc, success in results.items():
        status = "[OK] SUCCESS" if success else "[FAILED]"
        print(f"{status}: {desc}")
    
    print(f"\n{'='*60}")
    print("FIGURE LOCATIONS")
    print(f"{'='*60}")
    print("\nImage Model Visualizations:")
    print(f"  Location: {base_dir / 'image_detection' / 'DeepFake' / 'visualizations'}")
    print("\nAudio Model Visualizations:")
    print(f"  Location: {base_dir / 'audio_detection' / 'visualizations'}")
    print("\nVideo Model Visualizations:")
    print(f"  Location: {base_dir / 'video_detection' / 'visualizations'}")
    print(f"\n{'='*60}")

if __name__ == "__main__":
    main()

