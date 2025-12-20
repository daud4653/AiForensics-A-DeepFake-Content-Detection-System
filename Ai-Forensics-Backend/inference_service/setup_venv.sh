#!/bin/bash

echo "========================================"
echo "Setting up Python Virtual Environment"
echo "========================================"
echo ""

# Check if venv exists
if [ -f "../DeepFake Models/image_detection/DeepFake/venv/bin/python" ]; then
    echo "Found venv at: ../DeepFake Models/image_detection/DeepFake/venv"
    VENV_PATH="../DeepFake Models/image_detection/DeepFake/venv"
elif [ -f "../DeepFake Models/audio_detection/venv/bin/python" ]; then
    echo "Found venv at: ../DeepFake Models/audio_detection/venv"
    VENV_PATH="../DeepFake Models/audio_detection/venv"
else
    echo "No venv found. Please create one first."
    echo ""
    echo "To create venv, run:"
    echo "  cd 'DeepFake Models/image_detection/DeepFake'"
    echo "  python3 -m venv venv"
    echo "  source venv/bin/activate"
    echo "  pip install -r ../../../inference_service/requirements.txt"
    exit 1
fi

echo ""
echo "Activating venv and installing packages..."
echo ""

source "$VENV_PATH/bin/activate"
if [ $? -ne 0 ]; then
    echo "Failed to activate venv"
    exit 1
fi

echo "Upgrading pip..."
python -m pip install --upgrade pip

echo ""
echo "Installing required packages..."
echo "This may take several minutes..."
echo ""

pip install -r requirements.txt

if [ $? -ne 0 ]; then
    echo ""
    echo "Installation failed!"
    exit 1
fi

echo ""
echo "========================================"
echo "Installation complete!"
echo "========================================"
echo ""
echo "You can now use the inference services."


