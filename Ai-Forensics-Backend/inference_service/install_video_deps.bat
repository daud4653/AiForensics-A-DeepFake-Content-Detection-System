@echo off
echo Installing video detection dependencies...
echo.

REM Try to use the same Python that's being used by the inference service
python -m pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Installation failed. Trying with python3...
    python3 -m pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0
)

echo.
echo Installation complete!
pause

