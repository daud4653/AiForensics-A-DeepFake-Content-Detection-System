"""
Dataset loading and preprocessing for DeepFake Detection
"""
import gc
import os
import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader
import torchvision.transforms as transforms
from torchvision.transforms import functional as TF
from PIL import Image
from datasets import load_dataset
from tqdm import tqdm
import config

# Set environment variables to reduce memory usage
os.environ['HF_DATASETS_OFFLINE'] = '0'


class AdvancedAugmentation:
    """Advanced data augmentation techniques - reduced intensity to balance train/val"""
    def __init__(self):
        pass
    
    def __call__(self, img):
        # Random horizontal flip (50% chance)
        if np.random.random() > 0.5:
            img = TF.hflip(img)
        
        # Random rotation (30% chance, smaller angle)
        if np.random.random() > 0.7:
            angle = np.random.uniform(-5, 5)  # Reduced from -10 to 10
            img = TF.rotate(img, angle)
        
        # Color jitter (30% chance, less aggressive)
        if np.random.random() > 0.7:
            img = TF.adjust_brightness(img, np.random.uniform(0.9, 1.1))  # Reduced range
            img = TF.adjust_contrast(img, np.random.uniform(0.9, 1.1))  # Reduced range
        
        return img


def get_transforms():
    """Get data transforms"""
    train_transform = transforms.Compose([
        AdvancedAugmentation(),
        transforms.Resize((256, 256)),
        transforms.RandomCrop(224),
        transforms.RandomHorizontalFlip(p=0.5),  # Additional standard augmentation
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        transforms.RandomErasing(p=0.1, scale=(0.02, 0.1))  # Add random erasing for regularization
    ])
    
    val_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    test_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    return train_transform, val_transform, test_transform


class DeepFakeDataset(Dataset):
    """Custom Dataset class for DeepFake detection - loads images from paths"""
    def __init__(self, dataset_split, transform=None):
        # Handle both list and HuggingFace dataset formats
        if isinstance(dataset_split, list):
            self.dataset = dataset_split
        else:
            # Convert HuggingFace dataset to list for faster access
            self.dataset = list(dataset_split) if hasattr(dataset_split, '__iter__') else dataset_split
        self.transform = transform
        
    def __len__(self):
        return len(self.dataset)
    
    def __getitem__(self, idx):
        item = self.dataset[idx]
        
        # Get image - could be path (string) or PIL Image
        if 'image' in item:
            image_data = item['image']
        elif 'pixel_values' in item:
            image_data = item['pixel_values']
        else:
            raise KeyError("Image key not found in dataset")
        
        # Handle different image data types - optimized for memory
        if isinstance(image_data, np.ndarray):
            # NumPy array (most memory efficient - what we store now)
            if image_data.dtype != np.uint8:
                if image_data.max() <= 1.0:
                    image_data = (image_data * 255).astype(np.uint8)
                else:
                    image_data = image_data.astype(np.uint8)
            if len(image_data.shape) == 2:
                image_data = np.stack([image_data] * 3, axis=-1)
            image = Image.fromarray(image_data).convert('RGB')
        elif isinstance(image_data, Image.Image):
            # PIL Image
            image = image_data.convert('RGB')
        elif isinstance(image_data, str):
            # File path
            try:
                image = Image.open(image_data).convert('RGB')
            except:
                raise ValueError(f"Cannot load image from path")
        elif isinstance(image_data, torch.Tensor):
            # PyTorch tensor
            image = transforms.ToPILImage()(image_data).convert('RGB')
        elif hasattr(image_data, 'convert'):
            # PIL-like object
            image = image_data.convert('RGB')
        else:
            # Try to convert to array
            try:
                img_array = np.array(image_data)
                if img_array.dtype != np.uint8:
                    if img_array.max() <= 1.0:
                        img_array = (img_array * 255).astype(np.uint8)
                if len(img_array.shape) == 2:
                    img_array = np.stack([img_array] * 3, axis=-1)
                image = Image.fromarray(img_array).convert('RGB')
            except:
                raise ValueError(f"Cannot process image data: {type(image_data)}")
        
        # Get label
        if 'label' in item:
            label = item['label']
        elif 'labels' in item:
            label = item['labels']
        else:
            label = 0
        
        # Convert label to binary if needed
        if isinstance(label, (list, tuple)):
            label = label[0] if len(label) > 0 else 0
        
        # Ensure binary classification (0: real, 1: fake)
        if isinstance(label, (float, np.floating)):
            label = int(label)
        if label > 1:
            label = 1 if label > 0 else 0
        label = max(0, min(1, int(label)))
        
        # Apply transforms
        if self.transform:
            image = self.transform(image)
        
        return image, torch.tensor(label, dtype=torch.long)


def load_and_balance_dataset():
    """Load SIDA dataset and create balanced splits"""
    print("="*60)
    print("Loading SIDA dataset from Hugging Face (Memory-Efficient Mode)...")
    print("="*60)
    
    # Load dataset with streaming
    print("\nLoading dataset in streaming mode (memory-efficient)...")
    print("Storing only image paths and labels to minimize memory usage.")
    
    try:
        # Remove trust_remote_code (deprecated) and use streaming with better memory management
        dataset_stream = load_dataset(config.DATASET_NAME, streaming=True)
        print("✓ Dataset streaming initialized")
        
        stream_train = dataset_stream["train"]
        stream_val = dataset_stream.get("validation", None) or dataset_stream.get("val", None)
        print("✓ Streams ready - processing samples on-the-fly...")
        
    except Exception as e:
        print(f"\n⚠ Error with streaming: {e}")
        print("Trying regular load (may use more memory)...")
        try:
            dataset = load_dataset(config.DATASET_NAME)
            stream_train = dataset["train"]
            stream_val = dataset.get("validation", None) or dataset.get("val", None)
            print("✓ Loaded in regular mode")
        except Exception as e2:
            print(f"❌ Failed to load dataset: {e2}")
            raise
    
    # Check structure
    print("\nChecking dataset structure...")
    try:
        sample = next(iter(stream_train))
        print(f"Sample keys: {list(sample.keys())}")
        if 'label' in sample:
            print(f"Label type: {type(sample['label'])}, Sample label: {sample['label']}")
    except Exception as e:
        print(f"⚠ Could not check structure: {e}")
    
    gc.collect()
    
    print("\n" + "="*60)
    print("Creating balanced dataset splits (Memory-Efficient - Storing Only Paths)...")
    print("="*60)
    
    # 1. Create balanced train split
    print(f"\n[1/3] Creating {config.TRAIN_TARGET*2}K TRAIN ({config.TRAIN_TARGET}k real, {config.TRAIN_TARGET}k fake)...")
    real_train = []
    fake_train = []
    
    pbar = tqdm(total=config.TRAIN_TARGET*2, desc="Train Balancing", ncols=100)
    
    # Process in smaller chunks to avoid memory issues
    chunk_size = 500  # More frequent cleanup
    processed = 0
    
    for sample in stream_train:
        try:
            label = int(sample["label"])
            
            # Extract image - convert to numpy array and store as bytes to save memory
            img_data = sample["image"]
            
            # Convert to numpy array immediately (smaller than PIL Image in memory)
            try:
                if isinstance(img_data, Image.Image):
                    img_array = np.array(img_data.convert('RGB'))
                elif isinstance(img_data, str):
                    img_array = np.array(Image.open(img_data).convert('RGB'))
                elif isinstance(img_data, np.ndarray):
                    if img_data.dtype != np.uint8:
                        if img_data.max() <= 1.0:
                            img_array = (img_data * 255).astype(np.uint8)
                        else:
                            img_array = img_data.astype(np.uint8)
                    else:
                        img_array = img_data
                    if len(img_array.shape) == 2:
                        img_array = np.stack([img_array] * 3, axis=-1)
                elif hasattr(img_data, 'convert'):
                    img_array = np.array(img_data.convert('RGB'))
                else:
                    continue
                
                # Store as uint8 array (much smaller than PIL Image object)
                # We'll convert back to PIL in __getitem__
                if label == 0 and len(real_train) < config.TRAIN_TARGET:
                    real_train.append({"image": img_array, "label": 0})
                    pbar.update(1)
                elif label == 1 and len(fake_train) < config.TRAIN_TARGET:
                    fake_train.append({"image": img_array, "label": 1})
                    pbar.update(1)
            except Exception as e:
                continue
            
            processed += 1
            # Periodic memory cleanup
            if processed % chunk_size == 0:
                gc.collect()
            
            if len(real_train) >= config.TRAIN_TARGET and len(fake_train) >= config.TRAIN_TARGET:
                break
        except MemoryError:
            print("\n⚠ Memory error - trying to free memory...")
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            continue
        except Exception as e:
            continue
    
    pbar.close()
    train_split = real_train + fake_train
    print(f"✓ Train ready: {len(train_split)} samples")
    
    del real_train, fake_train
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    
    # 2. Create balanced val split
    print(f"\n[2/3] Creating {config.VAL_TARGET*2}K VAL ({config.VAL_TARGET}k real, {config.VAL_TARGET}k fake)...")
    
    if stream_val is None:
        print("⚠ No validation split found. Skipping validation split creation.")
        val_split = None
    else:
        real_val = []
        fake_val = []
        
        pbar_val = tqdm(total=config.VAL_TARGET*2, desc="Val Balancing", ncols=100)
        
        processed_val = 0
        chunk_size = 250  # More frequent cleanup
        
        for sample in stream_val:
            try:
                label = int(sample["label"])
                
                img_data = sample["image"]
                # Convert to numpy array (memory efficient)
                try:
                    if isinstance(img_data, Image.Image):
                        img_array = np.array(img_data.convert('RGB'))
                    elif isinstance(img_data, str):
                        img_array = np.array(Image.open(img_data).convert('RGB'))
                    elif isinstance(img_data, np.ndarray):
                        if img_data.dtype != np.uint8:
                            if img_data.max() <= 1.0:
                                img_array = (img_data * 255).astype(np.uint8)
                            else:
                                img_array = img_data.astype(np.uint8)
                        else:
                            img_array = img_data
                        if len(img_array.shape) == 2:
                            img_array = np.stack([img_array] * 3, axis=-1)
                    elif hasattr(img_data, 'convert'):
                        img_array = np.array(img_data.convert('RGB'))
                    else:
                        continue
                    
                    if label == 0 and len(real_val) < config.VAL_TARGET:
                        real_val.append({"image": img_array, "label": 0})
                        pbar_val.update(1)
                    elif label == 1 and len(fake_val) < config.VAL_TARGET:
                        fake_val.append({"image": img_array, "label": 1})
                        pbar_val.update(1)
                except Exception as e:
                    continue
                
                processed_val += 1
                if processed_val % chunk_size == 0:
                    gc.collect()
                
                if len(real_val) >= config.VAL_TARGET and len(fake_val) >= config.VAL_TARGET:
                    break
            except MemoryError:
                print("\n⚠ Memory error - freeing memory...")
                gc.collect()
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                continue
            except Exception as e:
                continue
        
        pbar_val.close()
        val_split = real_val + fake_val
        print(f"✓ Val ready: {len(val_split)} samples")
        
        del real_val, fake_val
        gc.collect()
    
    # 3. Create balanced test split
    print(f"\n[3/3] Creating {config.TEST_TARGET*2}K TEST ({config.TEST_TARGET}k real, {config.TEST_TARGET}k fake)...")
    
    if stream_val is None:
        try:
            stream_train2 = load_dataset(config.DATASET_NAME, split="train", streaming=True)
            test_source = stream_train2
        except:
            test_source = None
    else:
        try:
            stream_val2 = load_dataset(config.DATASET_NAME, split="validation", streaming=True)
            test_source = stream_val2
        except:
            try:
                stream_val2 = load_dataset(config.DATASET_NAME, split="val", streaming=True)
                test_source = stream_val2
            except:
                test_source = None
    
    if test_source is None:
        print("⚠ Could not reload stream for test. Test split will be empty.")
        test_split = []
    else:
        real_test = []
        fake_test = []
        
        pbar_test = tqdm(total=config.TEST_TARGET*2, desc="Test Balancing", ncols=100)
        
        processed_test = 0
        chunk_size = 250  # More frequent cleanup
        
        for sample in test_source:
            try:
                label = int(sample["label"])
                
                img_data = sample["image"]
                # Convert to numpy array (memory efficient)
                try:
                    if isinstance(img_data, Image.Image):
                        img_array = np.array(img_data.convert('RGB'))
                    elif isinstance(img_data, str):
                        img_array = np.array(Image.open(img_data).convert('RGB'))
                    elif isinstance(img_data, np.ndarray):
                        if img_data.dtype != np.uint8:
                            if img_data.max() <= 1.0:
                                img_array = (img_data * 255).astype(np.uint8)
                            else:
                                img_array = img_data.astype(np.uint8)
                        else:
                            img_array = img_data
                        if len(img_array.shape) == 2:
                            img_array = np.stack([img_array] * 3, axis=-1)
                    elif hasattr(img_data, 'convert'):
                        img_array = np.array(img_data.convert('RGB'))
                    else:
                        continue
                    
                    if label == 0 and len(real_test) < config.TEST_TARGET:
                        real_test.append({"image": img_array, "label": 0})
                        pbar_test.update(1)
                    elif label == 1 and len(fake_test) < config.TEST_TARGET:
                        fake_test.append({"image": img_array, "label": 1})
                        pbar_test.update(1)
                except Exception as e:
                    continue
                
                processed_test += 1
                if processed_test % chunk_size == 0:
                    gc.collect()
                
                if len(real_test) >= config.TEST_TARGET and len(fake_test) >= config.TEST_TARGET:
                    break
            except MemoryError:
                print("\n⚠ Memory error - freeing memory...")
                gc.collect()
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                continue
            except Exception as e:
                continue
        
        pbar_test.close()
        test_split = real_test + fake_test
        print(f"✓ Test ready: {len(test_split)} samples")
        
        del real_test, fake_test
        gc.collect()
    
    print("\n" + "="*60)
    print("Balanced split summary:")
    print("="*60)
    print(f"Train: {len(train_split):,} samples")
    if val_split:
        print(f"Val:   {len(val_split):,} samples")
    print(f"Test:  {len(test_split):,} samples")
    print("="*60)
    
    balanced_dataset = {
        'train': train_split,
        'val': val_split,
        'test': test_split
    }
    
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    print("\n✓ Memory cleanup complete. Ready for training!")
    
    return balanced_dataset


def verify_dataset(dataset, num_samples=5):
    """Verify dataset is loading correctly"""
    print("\nVerifying dataset...")
    real_count = 0
    fake_count = 0
    error_count = 0
    
    for i in range(min(num_samples, len(dataset))):
        try:
            image, label = dataset[i]
            if label.item() == 0:
                real_count += 1
            else:
                fake_count += 1
            
            # Check if image is valid
            if isinstance(image, torch.Tensor):
                if image.min() == image.max() == 0:
                    print(f"⚠ Warning: Sample {i} appears to be all zeros")
                print(f"Sample {i}: Label={label.item()}, Image shape={image.shape}, Min={image.min():.3f}, Max={image.max():.3f}")
        except Exception as e:
            print(f"❌ Error loading sample {i}: {e}")
            error_count += 1
    
    print(f"✓ Verified {num_samples} samples: Real={real_count}, Fake={fake_count}, Errors={error_count}")
    return error_count == 0


def create_dataloaders(balanced_dataset):
    """Create PyTorch dataloaders from balanced dataset"""
    train_transform, val_transform, test_transform = get_transforms()
    
    print("\n" + "="*60)
    print("Creating PyTorch datasets from balanced splits...")
    print("="*60)
    
    train_dataset = DeepFakeDataset(balanced_dataset['train'], transform=train_transform) if balanced_dataset['train'] else None
    val_dataset = DeepFakeDataset(balanced_dataset['val'], transform=val_transform) if balanced_dataset['val'] else None
    test_dataset = DeepFakeDataset(balanced_dataset['test'], transform=test_transform) if balanced_dataset['test'] else None
    
    print(f"✓ Train dataset: {len(train_dataset) if train_dataset else 0} samples")
    print(f"✓ Val dataset: {len(val_dataset) if val_dataset else 0} samples")
    print(f"✓ Test dataset: {len(test_dataset) if test_dataset else 0} samples")
    
    # Verify datasets
    if train_dataset:
        print("\nVerifying train dataset...")
        verify_dataset(train_dataset, num_samples=5)
    if val_dataset:
        print("\nVerifying val dataset...")
        verify_dataset(val_dataset, num_samples=3)
    
    train_loader = DataLoader(
        train_dataset, 
        batch_size=config.BATCH_SIZE, 
        shuffle=True, 
        num_workers=config.NUM_WORKERS, 
        pin_memory=config.PIN_MEMORY,
        persistent_workers=True if config.NUM_WORKERS > 0 else False,
        drop_last=False  # Don't drop incomplete batches
    ) if train_dataset else None
    
    val_loader = DataLoader(
        val_dataset, 
        batch_size=config.BATCH_SIZE, 
        shuffle=False, 
        num_workers=config.NUM_WORKERS, 
        pin_memory=config.PIN_MEMORY,
        persistent_workers=True if config.NUM_WORKERS > 0 else False,
        drop_last=False
    ) if val_dataset else None
    
    test_loader = DataLoader(
        test_dataset, 
        batch_size=config.BATCH_SIZE, 
        shuffle=False, 
        num_workers=config.NUM_WORKERS, 
        pin_memory=config.PIN_MEMORY,
        persistent_workers=True if config.NUM_WORKERS > 0 else False,
        drop_last=False
    ) if test_dataset else None
    
    print(f"\nTrain batches: {len(train_loader) if train_loader else 0}")
    print(f"Val batches: {len(val_loader) if val_loader else 0}")
    print(f"Test batches: {len(test_loader) if test_loader else 0}")
    print(f"Batch size: {config.BATCH_SIZE}")
    print(f"Using pin_memory: {config.PIN_MEMORY} (GPU optimization)")
    
    return train_loader, val_loader, test_loader

