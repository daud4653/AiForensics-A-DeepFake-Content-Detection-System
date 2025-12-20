# Install Python Dependencies for Inference Service
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Installing Python Dependencies" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Find Python
$python = $null
$pythonPaths = @(
    "python3",
    "python",
    "py"
)

foreach ($py in $pythonPaths) {
    try {
        $result = & $py --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            $python = $py
            Write-Host "Found Python: $py" -ForegroundColor Green
            Write-Host "Version: $result" -ForegroundColor Green
            break
        }
    } catch {
        continue
    }
}

if (-not $python) {
    Write-Host "ERROR: Python not found!" -ForegroundColor Red
    Write-Host "Please install Python 3.7+ from python.org" -ForegroundColor Yellow
    exit 1
}

# Get requirements file path
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$requirementsFile = Join-Path $scriptDir "requirements.txt"

if (-not (Test-Path $requirementsFile)) {
    Write-Host "ERROR: requirements.txt not found at: $requirementsFile" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Upgrading pip..." -ForegroundColor Yellow
& $python -m pip install --upgrade pip --quiet
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: Failed to upgrade pip, continuing anyway..." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Installing packages from requirements.txt..." -ForegroundColor Yellow
Write-Host "This may take 5-10 minutes (PyTorch is large)..." -ForegroundColor Yellow
Write-Host ""

& $python -m pip install -r $requirementsFile

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Installation Complete!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Verifying installation..." -ForegroundColor Yellow
    & $python -c "import torch; print(f'PyTorch {torch.__version__} installed successfully!')"
    Write-Host ""
    Write-Host "You can now restart your Node.js server." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "Installation Failed!" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please check the error messages above." -ForegroundColor Yellow
    exit 1
}


