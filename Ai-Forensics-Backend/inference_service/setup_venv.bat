@echo off
echo ========================================
echo Setting up Python Virtual Environment
echo ========================================
echo.

REM Check if venv exists
if exist "..\DeepFake Models\image_detection\DeepFake\venv\Scripts\python.exe" (
    echo Found venv at: ..\DeepFake Models\image_detection\DeepFake\venv
    set VENV_PATH=..\DeepFake Models\image_detection\DeepFake\venv\Scripts
    goto :install
)

if exist "..\DeepFake Models\audio_detection\venv\Scripts\python.exe" (
    echo Found venv at: ..\DeepFake Models\audio_detection\venv
    set VENV_PATH=..\DeepFake Models\audio_detection\venv\Scripts
    goto :install
)

echo No venv found. Please create one first.
echo.
echo To create venv, run:
echo   cd "DeepFake Models\image_detection\DeepFake"
echo   python -m venv venv
echo   venv\Scripts\activate
echo   pip install -r ..\..\..\inference_service\requirements.txt
pause
exit /b 1

:install
echo.
echo Activating venv and installing packages...
echo.

call "%VENV_PATH%\activate.bat"
if errorlevel 1 (
    echo Failed to activate venv
    pause
    exit /b 1
)

echo Upgrading pip...
python -m pip install --upgrade pip

echo.
echo Installing required packages...
echo This may take several minutes...
echo.

pip install -r requirements.txt

if errorlevel 1 (
    echo.
    echo Installation failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Installation complete!
echo ========================================
echo.
echo You can now use the inference services.
pause


