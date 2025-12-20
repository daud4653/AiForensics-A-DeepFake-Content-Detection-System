# src/preprocess_ffpp.py
import os, sys, shutil, argparse
from pathlib import Path
import random
import cv2
import numpy as np
from tqdm import tqdm
from math import ceil
from utils import seed_everything

use_retina = False
try:
    from retinaface import RetinaFace
    use_retina = True
except Exception:
    use_retina = False

if not use_retina:
    try:
        from facenet_pytorch import MTCNN
        from PIL import Image
        import torch
        mtcnn = MTCNN(keep_all=False, device='cuda' if torch.cuda.is_available() else 'cpu')
    except Exception as e:
        print("Install retina-face or facenet-pytorch. Exiting.", e)
        sys.exit(1)

EXTS = ('.mp4', '.avi', '.mov', '.mkv')

def list_videos(root):
    vids = []
    for ext in EXTS:
        vids.extend(Path(root).rglob(f'*{ext}'))
    return [str(p) for p in vids]

def detect_face_retina(img_bgr):
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    try:
        resp = RetinaFace.detect_faces(img_rgb)
        if not isinstance(resp, dict) or len(resp)==0:
            return None
        best = None; best_area=0
        for k,v in resp.items():
            box = v.get('facial_area')
            if box:
                x1,y1,x2,y2 = map(int, box)
                area=(x2-x1)*(y2-y1)
                if area>best_area:
                    best_area=area; best=(x1,y1,x2,y2)
        if not best: return None
        x1,y1,x2,y2=best
        face = img_rgb[max(0,y1):y2, max(0,x1):x2]
        return cv2.cvtColor(face, cv2.COLOR_RGB2BGR)
    except Exception:
        return None

def detect_face_mtcnn(img_bgr):
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(img_rgb)
    box = mtcnn.detect(pil)[0]
    if box is None: return None
    x1,y1,x2,y2 = map(int, box[0])
    if x2<=x1 or y2<=y1: return None
    face = img_rgb[max(0,y1):y2, max(0,x1):x2]
    return cv2.cvtColor(face, cv2.COLOR_RGB2BGR)

def crop_face(img_bgr):
    return detect_face_retina(img_bgr) if use_retina else detect_face_mtcnn(img_bgr)

def save_face_sequence(video_path, out_dir, fps_extract=5, max_frames=None, resize=(380,380), save_flow=True):
    os.makedirs(out_dir, exist_ok=True)
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        return 0
    video_fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    frame_skip = max(1, int(round(video_fps / fps_extract)))
    i=0; saved=0
    prev_gray=None
    while True:
        ret, frame = cap.read()
        if not ret: break
        if i%frame_skip==0:
            face = crop_face(frame)
            if face is not None:
                face = cv2.resize(face, resize)
                fname = os.path.join(out_dir, f'frame_{saved:04d}.jpg')
                cv2.imwrite(fname, face)
                if save_flow:
                    gray = cv2.cvtColor(face, cv2.COLOR_BGR2GRAY)
                    if prev_gray is None:
                        flow = np.zeros((resize[1], resize[0], 2), dtype=np.float32)
                    else:
                        f = cv2.calcOpticalFlowFarneback(prev_gray, gray, None,
                                                         pyr_scale=0.5, levels=3, winsize=15,
                                                         iterations=3, poly_n=5, poly_sigma=1.2, flags=0)
                        flow = f.astype(np.float32)
                    np.save(os.path.join(out_dir, f'flow_{saved:04d}.npy'), flow)
                    prev_gray = gray
                saved+=1
                if max_frames and saved>=max_frames: break
        i+=1
    cap.release()
    return saved

def build_dataset(raw_root='data/raw_videos', out_root='data/dataset', split=(0.7,0.15,0.15),
                  fps_extract=5, max_frames_per_video=64, seed=42, save_flow=True):
    seed_everything(seed)
    raw_root = Path(raw_root)
    assert raw_root.exists(), f'{raw_root} not found'
    entries=[]
    
    # Handle FaceForensics dataset structure
    # Structure can be:
    # 1. Standard: real/ and fake/ folders with videos directly
    # 2. FaceForensics nested: real/original_sequences/.../videos/ and fake/manipulated_sequences/.../videos/
    real_root = raw_root / 'real'
    fake_root = raw_root / 'fake'
    
    # Check for FaceForensics nested structure first
    real_sequences = real_root / 'original_sequences' if real_root.exists() else None
    fake_sequences = fake_root / 'manipulated_sequences' if fake_root.exists() else None
    
    if real_sequences and real_sequences.exists() and fake_sequences and fake_sequences.exists():
        # FaceForensics nested structure: real/original_sequences/... and fake/manipulated_sequences/...
        print("Detected FaceForensics nested structure")
        
        # Find real videos from original_sequences (actors, youtube, etc.)
        real_vids = list_videos(real_sequences)
        for v in real_vids:
            entries.append((v, 'real'))
        
        # Find fake videos from manipulated_sequences (Deepfakes, deepfakedetection, face2face, etc.)
        # Common manipulation methods: Deepfakes, deepfakedetection, face2face, faceswap, neuraltextures
        manipulation_methods = ['Deepfakes', 'deepfakes', 'deepfakedetection', 'DeepFakeDetection', 
                              'face2face', 'Face2Face', 'faceswap', 'FaceSwap', 
                              'neuraltextures', 'NeuralTextures']
        
        for manip_method in manipulation_methods:
            manip_path = fake_sequences / manip_method
            if manip_path.exists():
                vids = list_videos(manip_path)
                for v in vids:
                    entries.append((v, 'fake'))
                print(f"  Found {len(vids)} videos in {manip_method}")
    
    elif real_root.exists() and fake_root.exists():
        # Standard structure: videos directly in real/ and fake/ folders
        print("Detected standard structure")
        for label_root, label_name in [(real_root, 'real'), (fake_root, 'fake')]:
            vids = list_videos(label_root)
            for v in vids:
                entries.append((v, label_name))
    else:
        # Fallback: try to find any videos recursively
        print("Using fallback: searching recursively for videos")
        all_vids = list_videos(raw_root)
        
        # Try to infer labels from path
        for v_path in all_vids:
            v_str = str(v_path).lower()
            if 'original' in v_str or 'real' in v_str or 'actor' in v_str or 'youtube' in v_str:
                entries.append((v_path, 'real'))
            elif any(manip in v_str for manip in ['deepfake', 'face2face', 'faceswap', 'neural', 'manipulated']):
                entries.append((v_path, 'fake'))
            else:
                # Default: assume fake if in fake folder, real otherwise
                if 'fake' in v_str:
                    entries.append((v_path, 'fake'))
                else:
                    entries.append((v_path, 'real'))
    
    print(f"Found {len(entries)} videos (real: {sum(1 for _, l in entries if l=='real')}, fake: {sum(1 for _, l in entries if l=='fake')})")
    random.shuffle(entries)
    n=len(entries)
    n_train=int(split[0]*n); n_val=int(split[1]*n)
    train=entries[:n_train]; val=entries[n_train:n_train+n_val]; test=entries[n_train+n_val:]
    parts=[('train', train), ('val', val), ('test', test)]
    for part_name, items in parts:
        for vid_path, label in tqdm(items, desc=f'Processing {part_name}'):
            base = Path(vid_path).stem
            parent = Path(vid_path).parent.name
            vid_id = f"{label}_{parent}_{base}"
            out_dir = Path(out_root) / part_name / label / vid_id
            if any(out_dir.glob('frame_*.jpg')):
                continue
            saved = save_face_sequence(vid_path, str(out_dir),
                                       fps_extract=fps_extract, max_frames=max_frames_per_video,
                                       resize=(380,380), save_flow=save_flow)
            if saved==0:
                if out_dir.exists():
                    try: shutil.rmtree(out_dir)
                    except: pass
    print("Done preprocessing")

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument('--raw_root', default='data/raw_videos')
    parser.add_argument('--out_root', default='data/dataset')
    parser.add_argument('--fps', type=int, default=5)
    parser.add_argument('--max_frames', type=int, default=64)
    parser.add_argument('--seed', type=int, default=42)
    parser.add_argument('--no_flow', action='store_true', help='Disable optical flow saving')
    args=parser.parse_args()
    build_dataset(raw_root=args.raw_root, out_root=args.out_root, fps_extract=args.fps,
                  max_frames_per_video=args.max_frames, seed=args.seed, save_flow=not args.no_flow)
