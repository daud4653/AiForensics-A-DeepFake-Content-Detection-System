#!/bin/bash
echo "Installing video detection dependencies..."
echo

# Try to use the same Python that's being used by the inference service
python -m pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0

if [ $? -ne 0 ]; then
    echo
    echo "Installation failed. Trying with python3..."
    python3 -m pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0
fi

echo
echo "Installation complete!"

