/**
 * Service to call Python inference scripts
 */
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check if venv's Python executable exists by reading pyvenv.cfg
function checkVenvPythonExists(venvDir) {
  try {
    const pyvenvCfgPath = path.join(venvDir, 'pyvenv.cfg');
    if (fs.existsSync(pyvenvCfgPath)) {
      const config = fs.readFileSync(pyvenvCfgPath, 'utf8');
      const executableMatch = config.match(/^executable\s*=\s*(.+)$/m);
      if (executableMatch) {
        const pythonPath = executableMatch[1].trim();
        // Remove quotes if present
        const cleanPath = pythonPath.replace(/^["']|["']$/g, '');
        if (fs.existsSync(cleanPath)) {
          return true;
        } else {
          console.log(`  ⚠️ Venv references non-existent Python: ${cleanPath}`);
          return false;
        }
      }
    }
    // If no pyvenv.cfg, assume it might work (older venv format)
    return true;
  } catch (e) {
    // If we can't read the config, try anyway
    return true;
  }
}

// Get Python executable (try venv first, then system python)
async function getPythonExecutable() {
  // Try to find venv Python in the model directories
  const venvConfigs = [
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'venv', 'Scripts', 'python.exe'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'venv'),
      name: 'Image Detection (venv)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'venv', 'bin', 'python'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'venv'),
      name: 'Image Detection (venv)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'deepfake310', 'Scripts', 'python.exe'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'image_detection', 'DeepFake', 'deepfake310'),
      name: 'Image Detection (deepfake310)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'audio_detection', 'venv', 'Scripts', 'python.exe'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'audio_detection', 'venv'),
      name: 'Audio Detection (venv)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'audio_detection', 'venv', 'bin', 'python'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'audio_detection', 'venv'),
      name: 'Audio Detection (venv)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'video_detection', 'venv', 'Scripts', 'python.exe'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'video_detection', 'venv'),
      name: 'Video Detection (venv)'
    },
    { 
      pythonPath: path.join(__dirname, '..', 'DeepFake Models', 'video_detection', 'venv', 'bin', 'python'),
      venvDir: path.join(__dirname, '..', 'DeepFake Models', 'video_detection', 'venv'),
      name: 'Video Detection (venv)'
    },
  ];
  
  console.log('Checking for venv Python...');
  for (const venvConfig of venvConfigs) {
    const normalizedPath = path.normalize(venvConfig.pythonPath);
    console.log(`Checking: ${venvConfig.name} at ${normalizedPath}`);
    
    if (fs.existsSync(normalizedPath)) {
      // Check if the venv's Python executable exists
      if (!checkVenvPythonExists(venvConfig.venvDir)) {
        console.log(`  ❌ Skipping: venv Python executable doesn't exist`);
        continue;
      }
      
      try {
        // Test if Python works
        const testCmd = process.platform === 'win32' 
          ? `"${normalizedPath}" --version`
          : `"${normalizedPath}" --version`;
        await execAsync(testCmd, { timeout: 5000 });
        console.log(`✅ Found working venv Python: ${normalizedPath}`);
        return normalizedPath;
      } catch (e) {
        console.warn(`  ⚠️ Venv Python test failed: ${e.message.substring(0, 100)}`);
      }
    } else {
      console.log(`  ❌ Not found: ${normalizedPath}`);
    }
  }
  
  console.log('⚠️ No working venv Python found, falling back to system Python');
  // Fallback to system Python (try 'python' first on Windows)
  try {
    await execAsync('python --version', { timeout: 5000 });
    console.log('✅ Using system python');
    return 'python';
  } catch {
    try {
      await execAsync('python3 --version', { timeout: 5000 });
      console.log('✅ Using system python3');
      return 'python3';
    } catch {
      throw new Error('Python not found. Please install Python 3.7+ or recreate venvs with: python -m venv <venv_path>');
    }
  }
}

/**
 * Run image inference
 */
export async function runImageInference(imagePath) {
  let outputPath = null;
  try {
    const python = await getPythonExecutable();
    const scriptPath = path.join(__dirname, 'image_inference.py');
    
    // Check if script exists
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Inference script not found: ${scriptPath}`);
    }
    
    // Check if image file exists
    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }
    
    // Create temp output file
    outputPath = path.join(__dirname, '..', 'uploads', `result_${Date.now()}.json`);
    
    // Build command - always quote python path
    const pythonCmd = `"${python}"`;
    const command = `${pythonCmd} "${scriptPath}" --image "${imagePath}" --output "${outputPath}"`;
    
    console.log(`Running: ${command}`);
    let stdout = '';
    let stderr = '';
    
    try {
      const result = await execAsync(command, {
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        timeout: 60000 // 60 second timeout
      });
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (execError) {
      stdout = execError.stdout || '';
      stderr = execError.stderr || execError.message || '';
      console.error('Command execution error:', execError.message);
    }
    
    if (stderr && !stderr.includes('Using device') && !stderr.includes('Loading model')) {
      console.warn('Python stderr:', stderr.substring(0, 500));
    }
    
    // Read result (script should always create output file)
    if (outputPath && fs.existsSync(outputPath)) {
      try {
        const result = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        // Clean up temp file
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp file:', e);
        }
        
        // Check if there's an error in the result
        if (result.error) {
          throw new Error(`Image inference error: ${result.error}`);
        }
        
        return result;
      } catch (parseError) {
        throw new Error(`Failed to parse result file: ${parseError.message}`);
      }
    } else {
      const fullError = stderr || stdout || 'Unknown error';
      throw new Error(`Inference script did not produce output file. Error: ${fullError.substring(0, 500)}`);
    }
  } catch (error) {
    console.error('Image inference error:', error);
    
    // Try to read output file even on error (script should create it)
    if (outputPath && fs.existsSync(outputPath)) {
      try {
        const errorResult = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        if (errorResult.error) {
          throw new Error(`Image inference failed: ${errorResult.error}`);
        }
        // If we got here, return the result even though exec failed
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp file:', e);
        }
        return errorResult;
      } catch (e) {
        // Continue to throw original error
        console.error('Error reading output file:', e);
      }
    }
    
    const errorMessage = error?.message || 'Unknown error occurred';
    throw new Error(`Image inference failed: ${errorMessage}`);
  }
}

/**
 * Generate Grad-CAM visualization for an image
 */
export async function runImageGradCAM(imagePath, targetClass = null) {
  try {
    const python = await getPythonExecutable();
    const scriptPath = path.join(__dirname, 'image_inference.py');
    
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Inference script not found: ${scriptPath}`);
    }
    
    // Create temp output files
    const outputPath = path.join(__dirname, '..', 'uploads', `result_${Date.now()}.json`);
    const gradcamPath = path.join(__dirname, '..', 'uploads', `gradcam_${Date.now()}.png`);
    
    // Build command
    const pythonCmd = `"${python}"`;
    let command = `${pythonCmd} "${scriptPath}" --image "${imagePath}" --output "${outputPath}" --gradcam --gradcam-output "${gradcamPath}"`;
    if (targetClass !== null) {
      command += ` --target-class ${targetClass}`;
    }
    
    console.log(`Running Grad-CAM: ${command}`);
    let stdout = '';
    let stderr = '';
    
    try {
      const result = await execAsync(command, {
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000 // 2 minute timeout for Grad-CAM
      });
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (execError) {
      stdout = execError.stdout || '';
      stderr = execError.stderr || execError.message || '';
      console.error('Grad-CAM command execution error:', execError.message);
    }
    
    if (stderr && !stderr.includes('Using device') && !stderr.includes('Loading model')) {
      console.warn('Python stderr:', stderr.substring(0, 500));
    }
    
    // Read result file
    if (fs.existsSync(outputPath)) {
      try {
        const result = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp result file:', e);
        }
        
        if (result.error) {
          throw new Error(`Grad-CAM generation error: ${result.error}`);
        }
        
        // Check if Grad-CAM was generated
        if (result.gradcam_generated && fs.existsSync(gradcamPath)) {
          // Return the path to the Grad-CAM image
          const gradcamUrl = `/uploads/${path.basename(gradcamPath)}`;
          return {
            success: true,
            gradcamPath: gradcamPath,
            gradcamUrl: gradcamUrl,
            prediction: result.prediction,
            confidence: result.confidence
          };
        } else {
          throw new Error(result.gradcam_error || 'Grad-CAM generation failed');
        }
      } catch (parseError) {
        throw new Error(`Failed to parse result file: ${parseError.message}`);
      }
    } else {
      const fullError = stderr || stdout || 'Unknown error';
      throw new Error(`Grad-CAM script did not produce output file. Error: ${fullError.substring(0, 500)}`);
    }
  } catch (error) {
    console.error('Grad-CAM generation error:', error);
    throw new Error(`Grad-CAM generation failed: ${error.message}`);
  }
}

/**
 * Run audio inference
 */
export async function runAudioInference(audioPath) {
  try {
    const python = await getPythonExecutable();
    const scriptPath = path.join(__dirname, 'audio_inference.py');
    
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Inference script not found: ${scriptPath}`);
    }
    
    const outputPath = path.join(__dirname, '..', 'uploads', `result_${Date.now()}.json`);
    
    // Build command - always quote python path
    const pythonCmd = `"${python}"`;
    const command = `${pythonCmd} "${scriptPath}" --audio "${audioPath}" --strategy average --output "${outputPath}"`;
    
    console.log(`Running: ${command}`);
    let stdout = '';
    let stderr = '';
    
    try {
      const result = await execAsync(command, {
        maxBuffer: 10 * 1024 * 1024,
        timeout: 120000 // 2 minute timeout for audio
      });
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (execError) {
      // Capture stderr from the error object
      stdout = execError.stdout || '';
      stderr = execError.stderr || execError.message || '';
      console.error('Command execution error:', execError.message);
    }
    
    // Log all output for debugging
    if (stdout) {
      console.log('Python stdout:', stdout.substring(0, 500)); // Limit output
    }
    if (stderr) {
      // Log all stderr for debugging
      console.log('Python stderr:', stderr.substring(0, 1000)); // Limit output
    }
    
    // Check if output file was created (even on error, script should create it)
    if (fs.existsSync(outputPath)) {
      try {
        const result = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        // Clean up temp file
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp file:', e);
        }
        
        // Check if there's an error in the result
        if (result.error) {
          throw new Error(`Audio inference error: ${result.error}`);
        }
        
        return result;
      } catch (parseError) {
        throw new Error(`Failed to parse result file: ${parseError.message}. Stderr: ${stderr}`);
      }
    } else {
      // Output file not created - show full error
      const fullError = stderr || stdout || 'Unknown error';
      throw new Error(`Inference script did not produce output file. Error: ${fullError.substring(0, 500)}`);
    }
  } catch (error) {
    console.error('Audio inference error:', error);
    
    // Last resort: try to read output file even if exec failed
    // (sometimes execAsync throws even when script succeeds)
    if (fs.existsSync(outputPath)) {
      try {
        const errorResult = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        if (!errorResult.error) {
          // Script succeeded, return result
          try {
            fs.unlinkSync(outputPath);
          } catch (e) {}
          return errorResult;
        }
      } catch (e) {
        // Can't parse, continue with error
      }
    }
    
    // Include stderr in error message if available
    const errorMsg = error.stderr ? `${error.message}\nPython error: ${error.stderr}` : error.message;
    throw new Error(`Audio inference failed: ${errorMsg}`);
  }
}

/**
 * Run video inference with model selection
 */
export async function runVideoInference(videoPath, modelType = 'fast_balanced') {
  let outputPath = null;
  try {
    const python = await getPythonExecutable();
    const scriptPath = path.join(__dirname, 'video_inference_new.py');
    
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Video inference script not found: ${scriptPath}`);
    }
    
    if (!fs.existsSync(videoPath)) {
      throw new Error(`Video file not found: ${videoPath}`);
    }
    
    // Validate model type
    if (modelType !== 'fast_balanced' && modelType !== 'hybrid') {
      throw new Error(`Invalid model type: ${modelType}. Must be 'fast_balanced' or 'hybrid'`);
    }
    
    // Create temp output file
    outputPath = path.join(__dirname, '..', 'uploads', `result_${Date.now()}.json`);
    
    // Build command - always quote python path
    const pythonCmd = `"${python}"`;
    const command = `${pythonCmd} "${scriptPath}" --video "${videoPath}" --model-type ${modelType} --output "${outputPath}"`;
    
    console.log(`Running video inference: ${command}`);
    let stdout = '';
    let stderr = '';
    
    try {
      // Video inference may take longer, so increase timeout
      const result = await execAsync(command, {
        maxBuffer: 50 * 1024 * 1024, // 50MB buffer for video
        timeout: 300000 // 5 minute timeout for video analysis
      });
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (execError) {
      stdout = execError.stdout || '';
      stderr = execError.stderr || execError.message || '';
      console.error('Video inference command execution error:', execError.message);
    }
    
    // Check for missing dependencies error
    if (stderr && stderr.includes('ModuleNotFoundError') && stderr.includes('timm')) {
      const errorMsg = `Video detection dependencies not installed. Please run:\n` +
        `  pip install timm>=0.6.0 facenet-pytorch>=0.5.0 albumentations>=1.0.0\n` +
        `Or install all requirements:\n` +
        `  pip install -r "DeepFake Models/video_detection/requirements.txt"`;
      throw new Error(errorMsg);
    }
    
    // Log stderr warnings (but not all, as PyTorch is verbose)
    if (stderr && !stderr.includes('Using device') && !stderr.includes('Loading model') && 
        !stderr.includes('Model loaded') && !stderr.includes('num_workers') &&
        !stderr.includes('ModuleNotFoundError')) {
      console.warn('Python stderr:', stderr.substring(0, 500));
    }
    
    // Read result file
    if (outputPath && fs.existsSync(outputPath)) {
      try {
        const result = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        // Clean up temp file
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp file:', e);
        }
        
        // Check if there's an error in the result
        if (result.error) {
          throw new Error(`Video inference error: ${result.error}`);
        }
        
        return result;
      } catch (parseError) {
        throw new Error(`Failed to parse result file: ${parseError.message}`);
      }
    } else {
      const fullError = stderr || stdout || 'Unknown error';
      throw new Error(`Video inference script did not produce output file. Error: ${fullError.substring(0, 500)}`);
    }
  } catch (error) {
    console.error('Video inference error:', error);
    
    // Try to read output file even on error (script should create it)
    if (outputPath && fs.existsSync(outputPath)) {
      try {
        const errorResult = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        if (errorResult.error) {
          throw new Error(`Video inference failed: ${errorResult.error}`);
        }
        // If we got here, return the result even though exec failed
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.warn('Could not delete temp file:', e);
        }
        return errorResult;
      } catch (e) {
        // Continue to throw original error
        console.error('Error reading output file:', e);
      }
    }
    
    const errorMessage = error?.message || 'Unknown error occurred';
    throw new Error(`Video inference failed: ${errorMessage}`);
  }
}

/**
 * Generate Grad-CAM visualization for a video
 */
export async function runVideoGradCAM(videoPath, modelType = 'fast_balanced', targetFrameIdx = null) {
  let resultPath = null;
  let gradcamPath = null;
  try {
    const python = await getPythonExecutable();
    const scriptPath = path.join(__dirname, 'video_inference_new.py');
    
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Video inference script not found: ${scriptPath}`);
    }
    
    if (!fs.existsSync(videoPath)) {
      throw new Error(`Video file not found: ${videoPath}`);
    }
    
    // Validate model type
    if (modelType !== 'fast_balanced' && modelType !== 'hybrid') {
      throw new Error(`Invalid model type: ${modelType}. Must be 'fast_balanced' or 'hybrid'`);
    }
    
    // Create temp output files
    resultPath = path.join(__dirname, '..', 'uploads', `result_${Date.now()}.json`);
    gradcamPath = path.join(__dirname, '..', 'uploads', `gradcam_video_${Date.now()}.png`);
    
    // Build command
    const pythonCmd = `"${python}"`;
    let command = `${pythonCmd} "${scriptPath}" --video "${videoPath}" --model-type ${modelType} --output "${resultPath}" --gradcam --gradcam-output "${gradcamPath}"`;
    if (targetFrameIdx !== null) {
      command += ` --gradcam-frame ${targetFrameIdx}`;
    }
    
    console.log(`Running video Grad-CAM: ${command}`);
    let stdout = '';
    let stderr = '';
    
    try {
      const result = await execAsync(command, {
        maxBuffer: 50 * 1024 * 1024,
        timeout: 300000 // 5 minute timeout
      });
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (execError) {
      stdout = execError.stdout || '';
      stderr = execError.stderr || execError.message || '';
      console.error('Video Grad-CAM command execution error:', execError.message);
      // Log full stderr for debugging
      if (stderr) {
        console.error('Full stderr output:', stderr.substring(0, 2000));
      }
    }
    
    // Log all stderr for debugging (limit length)
    if (stderr) {
      const stderrLines = stderr.split('\n');
      const importantLines = stderrLines.filter(line => 
        line.includes('Error') || 
        line.includes('Traceback') || 
        line.includes('Exception') ||
        line.includes('Failed') ||
        line.includes('CRITICAL') ||
        line.trim().length > 0  // Include all non-empty lines
      );
      if (importantLines.length > 0) {
        console.error('Python stderr (important lines):', importantLines.slice(-20).join('\n')); // Last 20 lines
      }
      // Log full stderr if it's reasonable length
      if (stderr.length < 2000) {
        console.error('Full Python stderr:', stderr);
      }
    }
    
    // Also log stdout if it contains errors
    if (stdout && (stdout.includes('Error') || stdout.includes('Traceback') || stdout.includes('Exception'))) {
      console.error('Python stdout (contains errors):', stdout.substring(0, 1000));
    }
    
    // Read result file
    if (resultPath && fs.existsSync(resultPath)) {
      try {
        const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
        
        // Clean up temp result file
        try {
          fs.unlinkSync(resultPath);
        } catch (e) {
          console.warn('Could not delete temp result file:', e);
        }
        
        if (result.error) {
          throw new Error(`Video Grad-CAM error: ${result.error}`);
        }
        
        // Check if Grad-CAM was generated
        if (result.gradcam_generated && fs.existsSync(gradcamPath)) {
          const gradcamUrl = `/uploads/${path.basename(gradcamPath)}`;
          return {
            success: true,
            gradcamPath: gradcamPath,
            gradcamUrl: gradcamUrl,
            prediction: result.prediction,
            confidence: result.confidence
          };
        } else {
          throw new Error(result.gradcam_error || 'Grad-CAM generation failed');
        }
      } catch (parseError) {
        throw new Error(`Failed to parse result file: ${parseError.message}`);
      }
    } else {
      // Output file not created - extract actual error from stderr
      const fullError = stderr || stdout || 'Unknown error';
      
      // Try to extract error message from stderr
      let errorMsg = 'Unknown error';
      if (stderr) {
        const errorLines = stderr.split('\n').filter(line => 
          line.includes('Error') || 
          line.includes('Exception') || 
          line.includes('Traceback') ||
          line.includes('Failed')
        );
        if (errorLines.length > 0) {
          errorMsg = errorLines[errorLines.length - 1]; // Get last error line
        } else {
          errorMsg = stderr.substring(0, 500);
        }
      } else if (stdout) {
        errorMsg = stdout.substring(0, 500);
      }
      
      throw new Error(`Video Grad-CAM script did not produce output file. Error: ${errorMsg}`);
    }
  } catch (error) {
    console.error('Video Grad-CAM generation error:', error);
    
    // Try to read result file even on error
    if (resultPath && fs.existsSync(resultPath)) {
      try {
        const errorResult = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
        // Clean up temp file
        try {
          fs.unlinkSync(resultPath);
        } catch (e) {
          console.warn('Could not delete temp result file:', e);
        }
        if (errorResult.gradcam_error) {
          throw new Error(`Video Grad-CAM failed: ${errorResult.gradcam_error}`);
        }
        if (errorResult.error) {
          throw new Error(`Video inference error: ${errorResult.error}`);
        }
      } catch (e) {
        // Continue with original error if parsing fails
        console.error('Error reading result file:', e);
      }
    }
    
    const errorMessage = error?.message || 'Unknown error occurred';
    throw new Error(`Video Grad-CAM generation failed: ${errorMessage}`);
  }
}

