import React, { useState, useRef, useEffect } from 'react';
import { Player } from '@lottiefiles/react-lottie-player';
import { Image, Upload, FileUp, RefreshCw, AlertCircle, CheckCircle, XCircle, Shield, ShieldAlert, Eye, Zap, Cpu } from 'lucide-react';
import imageIcon from '../assets/image.json';
import LoadingBar from './LoadingBar';
import { useProgress } from '../hooks/useProgress';
import { fetchModelStats } from '../services/dataService';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Icon mapping for model stats
const ICON_MAP = {
  Zap,
  Cpu
};

const ImageUpload = () => {
  // Error boundary state
  const [hasError, setHasError] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);

  // Reset error on mount
  useEffect(() => {
    setHasError(false);
    setErrorInfo(null);
  }, []);

  // Error handler
  const handleError = (error, errorInfo) => {
    console.error('Component error:', error, errorInfo);
    setHasError(true);
    setErrorInfo(error?.message || 'An unexpected error occurred');
  };
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // 'success', 'error', or null
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);
  const [gradcamUrl, setGradcamUrl] = useState(null);
  const [isGeneratingGradcam, setIsGeneratingGradcam] = useState(false);
  const [showGradcam, setShowGradcam] = useState(false);
  const [selectedModel, setSelectedModel] = useState('image'); // 'image' or 'hybrid'
  const [modelStats, setModelStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  
  // Use shared progress hook
  const { progress, isUploading, isAnalyzing, startProgress, switchToAnalysis, completeProgress, resetProgress } = useProgress({
    uploadSpeed: 2.5,
    analyzeSpeed: 1.5,
    interval: 100,
    maxProgress: 95
  });

  // Fetch model stats on mount
  useEffect(() => {
    const loadModelStats = async () => {
      try {
        setLoadingStats(true);
        const stats = await fetchModelStats('image');
        // Map icon names to actual icon components
        if (stats) {
          Object.keys(stats).forEach(key => {
            if (stats[key].iconName && ICON_MAP[stats[key].iconName]) {
              stats[key].icon = ICON_MAP[stats[key].iconName];
            } else if (!stats[key].icon) {
              // Default icons
              stats[key].icon = key === 'hybrid' ? Cpu : Zap;
            }
          });
        }
        setModelStats(stats);
      } catch (err) {
        console.error('Error loading model stats:', err);
      } finally {
        setLoadingStats(false);
      }
    };
    loadModelStats();
  }, []);

  // Handle image drop
  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files[0];
    processFile(droppedFile);
  };

  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Process the selected or dropped file
  const processFile = (file) => {
    if (!file) return;
    
    try {
      if (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/jpg') {
        setImage(file);
        setUploadStatus(null);
        setAnalysisResult(null);
        setError(null);
        setGradcamUrl(null);
        setShowGradcam(false);
        
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          try {
            setImagePreview(reader.result);
          } catch (err) {
            console.error('Error setting image preview:', err);
            setError('Failed to load image preview');
          }
        };
        reader.onerror = () => {
          setError('Failed to read image file');
        };
        reader.readAsDataURL(file);
      } else {
        setUploadStatus('error');
        setError('Only PNG and JPG images are allowed!');
        setTimeout(() => {
          setUploadStatus(null);
          setError(null);
        }, 3000);
      }
    } catch (err) {
      console.error('Error processing file:', err);
      setError('Failed to process image file. Please try again.');
    }
  };

  // Handle browse images button click
  const handleBrowse = (e) => {
    const selectedFile = e.target.files[0];
    processFile(selectedFile);
  };

  // Open file dialog
  const onButtonClick = () => {
    if (inputRef.current) {
      inputRef.current.click();
    }
  };

  // Handle image upload and analysis
  const handleUpload = async () => {
    if (!image) {
      setError('Please select an image first');
      return;
    }
    
    try {
      // Cancel any existing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      // Create new abort controller
      abortControllerRef.current = new AbortController();
      
      setUploadStatus(null);
      setError(null);
      setAnalysisResult(null);
      setHasError(false);
      setErrorInfo(null);
      
      // Start progress
      startProgress('upload');
      
      const formData = new FormData();
      formData.append('file', image);
      
      // Add model type to form data
      formData.append('modelType', selectedModel === 'hybrid' ? 'hybrid' : 'image');
      
      // Upload and analyze
      const response = await fetch(`${API_BASE_URL}/api/media/upload-and-analyze`, {
        method: 'POST',
        body: formData,
        signal: abortControllerRef.current.signal,
      });
      
      // Switch to analysis phase
      switchToAnalysis();
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }
      
      const data = await response.json();
      
      if (data.analysis && data.analysis.error) {
        throw new Error(data.analysis.error);
      }
      
      setAnalysisResult(data.analysis);
      setUploadStatus('success');
      completeProgress();
    } catch (err) {
      // Don't show error if it was aborted
      if (err.name === 'AbortError') {
        return;
      }
      
      console.error('Upload error:', err);
      resetProgress();
      
      // Provide more specific error messages
      let errorMessage = 'Failed to upload and analyze image';
      const errMsg = err?.message || '';
      
      if (errMsg) {
        errorMessage = errMsg;
      } else if (err?.name === 'TypeError' && errMsg.includes('fetch')) {
        errorMessage = `Cannot connect to server. Please ensure the backend is running at ${API_BASE_URL}`;
      } else if (err?.name === 'NetworkError' || errMsg.includes('Failed to fetch')) {
        errorMessage = `Network error: Cannot reach server at ${API_BASE_URL}. Please check if the backend server is running.`;
      }
      
      setError(errorMessage);
      setUploadStatus('error');
      
      setTimeout(() => {
        setUploadStatus(null);
        setError(null);
      }, 5000);
    }
  };
  
  // Handle Grad-CAM generation
  const handleGenerateGradcam = async () => {
    if (!image) {
      setError('Please select an image first');
      return;
    }
    
    if (!analysisResult) {
      setError('Please analyze an image first before generating Grad-CAM');
      return;
    }
    
    setIsGeneratingGradcam(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', image);
      
      const response = await fetch(`${API_BASE_URL}/api/media/gradcam`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        let errorMessage = 'Failed to generate Grad-CAM';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          errorMessage = `Server error: ${response.status}`;
        }
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      
      // Safely set Grad-CAM URL
      if (data?.gradcamUrl) {
        setGradcamUrl(`${API_BASE_URL}${data.gradcamUrl}`);
        setShowGradcam(true);
      } else {
        throw new Error('No Grad-CAM URL received from server');
      }
    } catch (err) {
      console.error('Grad-CAM error:', err);
      setError(err?.message || 'Failed to generate Grad-CAM visualization');
      setGradcamUrl(null);
      setShowGradcam(false);
    } finally {
      setIsGeneratingGradcam(false);
    }
  };
  
  // Handle clear
  const handleClear = () => {
    // Cancel any ongoing upload
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // Reset all states
    setImage(null);
    setImagePreview(null);
    setUploadStatus(null);
    setAnalysisResult(null);
    setError(null);
    setGradcamUrl(null);
    setShowGradcam(false);
    setIsGeneratingGradcam(false);
    resetProgress();
    
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  // If there's a critical error, show error UI
  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle size={32} className="text-red-400" />
            <h3 className="text-xl font-bold text-red-400">Error</h3>
          </div>
          <p className="text-gray-300 mb-4">{errorInfo || 'An unexpected error occurred'}</p>
          <button
            onClick={() => {
              setHasError(false);
              setErrorInfo(null);
              setImage(null);
              setImagePreview(null);
              setAnalysisResult(null);
              setError(null);
            }}
            className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-lg border border-red-500/30"
          >
            Reset
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="flex flex-col">
      {/* Section Title */}
      <div className="text-center mb-8">
        <div className="inline-block relative">
          <h2 className="text-3xl md:text-3xl font-bold">Image Analysis</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
        <p className="text-gray-300 mt-8 max-w-2xl mx-auto">
          Upload an image to analyze for deepfake alterations. Our AI will examine the image and provide a detailed authenticity report.
        </p>
      </div>

      {/* Model Information and Upload Area - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 items-stretch">
        {/* Model Information Box */}
        {loadingStats ? (
          <div className="p-6 rounded-lg border-2 bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30 flex flex-col items-center justify-center min-h-[400px]">
            <RefreshCw size={32} className="text-cyan-400 animate-spin mb-4" />
            <p className="text-gray-300">Loading model information...</p>
          </div>
        ) : modelStats && Object.keys(modelStats).length > 0 ? (
          <div className={`p-6 rounded-lg border-2 flex flex-col overflow-hidden ${
            modelStats[selectedModel]?.isTrademark
              ? 'bg-gradient-to-r from-purple-900/20 to-blue-900/20 border-purple-500/30'
              : 'bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30'
          }`}>
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <Shield size={24} className={modelStats[selectedModel]?.isTrademark ? 'text-purple-400' : 'text-cyan-400'} />
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className={`text-xl font-bold ${modelStats[selectedModel]?.isTrademark ? 'text-purple-300' : 'text-cyan-300'}`}>
                  Model Information
                </h3>
                {modelStats[selectedModel]?.isTrademark && (
                  <span className="text-xs px-2 py-1 bg-purple-500/20 text-purple-300 rounded border border-purple-500/30 whitespace-nowrap">
                    Trademark Model
                  </span>
                )}
              </div>
            </div>
            
            {/* Model Selection */}
            <div className="mb-4">
              <p className="text-sm text-gray-400 mb-2">Select Model:</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(modelStats).sort(([a], [b]) => {
                  // Show hybrid (trademark) first
                  if (modelStats[a]?.isTrademark) return -1;
                  if (modelStats[b]?.isTrademark) return 1;
                  return 0;
                }).map(([key, stats]) => {
                  const Icon = stats.icon || Zap;
                  const isSelected = selectedModel === key;
                  const isTrademark = stats.isTrademark;
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedModel(key)}
                      className={`p-2 rounded-lg border transition-all duration-300 text-left relative ${
                        isSelected
                          ? isTrademark
                            ? 'border-purple-500 bg-purple-900/30'
                            : 'border-cyan-500 bg-cyan-900/30'
                          : 'border-gray-700 hover:border-cyan-500/50 bg-gray-800/30'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon size={16} className={isSelected ? (isTrademark ? 'text-purple-400' : 'text-cyan-400') : 'text-gray-400'} />
                        <span className={`text-xs font-semibold ${isSelected ? (isTrademark ? 'text-purple-300' : 'text-cyan-300') : 'text-gray-300'}`}>
                          {stats.name}
                        </span>
                        {isTrademark && (
                          <span className="text-[8px] px-1 py-0.5 bg-purple-500/20 text-purple-300 rounded border border-purple-500/30">
                            TM
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-400 mb-1">Model Architecture</p>
                <p className="text-white font-semibold">{modelStats[selectedModel]?.name || 'N/A'}</p>
                <p className="text-gray-300 text-sm mt-1">{modelStats[selectedModel]?.fullArchitecture || 'N/A'}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-800/50 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-1">Accuracy</p>
                  <p className="text-lg font-bold text-green-400">{modelStats[selectedModel]?.accuracyValue || 'N/A'}</p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-1">F1 Score</p>
                  <p className="text-lg font-bold text-cyan-400">{modelStats[selectedModel]?.f1Score || 'N/A'}</p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-1">Precision</p>
                  <p className="text-lg font-bold text-blue-400">{modelStats[selectedModel]?.precision || 'N/A'}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-800/50 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-1">Speed</p>
                  <p className="text-sm font-bold text-yellow-400">{modelStats[selectedModel]?.speed || 'N/A'}</p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-1">Recall</p>
                  <p className="text-sm font-bold text-purple-400">{modelStats[selectedModel]?.recall || 'N/A'}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-700/50 overflow-hidden">
                <p className="text-sm text-gray-400 mb-2">Detection Techniques:</p>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {(modelStats[selectedModel]?.techniques || []).map((technique, idx) => (
                    <span key={idx} className={`px-3 py-1 text-xs rounded-full border whitespace-nowrap ${
                      modelStats[selectedModel]?.isTrademark
                        ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                        : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    }`}>
                      {technique}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-lg border-2 bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30 flex flex-col items-center justify-center min-h-[400px]">
            <AlertCircle size={32} className="text-red-400 mb-4" />
            <p className="text-gray-300">Failed to load model information</p>
          </div>
        )}

        {/* Upload Area Box */}
        <div 
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 transition-all duration-300 min-h-full ${
            dragActive ? 'border-cyan-400 bg-cyan-900/20' : 'border-gray-700 hover:border-cyan-500/50'
          }`}
          onDrop={handleDrop}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
        >
        <div className="flex flex-col items-center space-y-6">
          {image ? (
            <div className="flex flex-col items-center w-full max-w-md">
              {imagePreview && (
                <img 
                  src={imagePreview} 
                  alt="Preview" 
                  className="max-w-full max-h-64 rounded-lg mb-4 border border-gray-700"
                />
              )}
              <div className="mb-4 bg-cyan-500/10 p-3 rounded-full">
                <Image size={32} className="text-cyan-400" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-semibold text-cyan-300 mb-2">Image Selected</h3>
                <p className="text-gray-300">{image?.name || 'Unknown'}</p>
                <p className="text-gray-400 text-sm mt-1">
                  {image?.size ? `${(image.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown size'}
                </p>
              </div>
            </div>
          ) : (
            <>
              <Player
                autoplay
                loop
                src={imageIcon}
                style={{ height: '120px', width: '120px' }}
                className="opacity-80"
              />
              <h3 className="text-xl font-semibold text-white">Drag & Drop Image Here</h3>
              <p className="text-gray-400 text-center max-w-md">
                Upload PNG or JPG images for analysis. Max file size: 10MB
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".png, .jpg, .jpeg"
                className="hidden"
                onChange={handleBrowse}
              />
            </>
          )}
        </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded-lg">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Status Messages */}
      {uploadStatus === 'error' && !error && (
        <div className="flex items-center gap-2 bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded-lg">
          <AlertCircle size={20} />
          <span>Only PNG and JPG images are allowed!</span>
        </div>
      )}

      {uploadStatus === 'success' && !isAnalyzing && (
        <div className="flex items-center gap-2 bg-green-900/20 border border-green-500/30 text-green-400 p-3 rounded-lg">
          <CheckCircle size={20} />
          <span>Analysis completed successfully!</span>
        </div>
      )}

      {/* Progress Bar */}
      <LoadingBar 
        isUploading={isUploading}
        isAnalyzing={isAnalyzing}
        progress={progress}
      />
      
      {/* Analysis Results */}
      {analysisResult && !isAnalyzing && (
        <div className="w-full mt-6 space-y-4">
          <div className={`p-6 rounded-lg border-2 ${
            analysisResult.isDeepFake 
              ? 'bg-red-900/20 border-red-500/30' 
              : 'bg-green-900/20 border-green-500/30'
          }`}>
            <div className="flex items-center gap-3 mb-4">
              {analysisResult.isDeepFake ? (
                <ShieldAlert size={32} className="text-red-400" />
              ) : (
                <Shield size={32} className="text-green-400" />
              )}
              <div>
                <h3 className="text-2xl font-bold text-white">
                  {analysisResult.prediction === 'FAKE' ? 'DeepFake Detected' : 'Authentic Image'}
                </h3>
              </div>
            </div>
            
            
            {analysisResult?.riskLevel && (
              <div className="mb-4">
                <p className="text-gray-300 mb-2">
                  <span className="font-semibold">Risk Level:</span>{' '}
                  <span className={`font-bold ${
                    analysisResult.riskLevel === 'High' ? 'text-red-400' :
                    analysisResult.riskLevel === 'Medium' ? 'text-yellow-400' :
                    'text-green-400'
                  }`}>
                    {analysisResult.riskLevel}
                  </span>
                </p>
              </div>
            )}
            
            {analysisResult?.analysisDetails && (
              <div className="mb-4 space-y-2">
                <h4 className="font-semibold text-white">Analysis Details:</h4>
                {analysisResult.analysisDetails?.facialAnalysis && (
                  <div className="bg-gray-800/30 p-3 rounded text-sm">
                    <p className="text-gray-300">
                      <span className="font-semibold">Facial Analysis:</span>{' '}
                      {analysisResult.analysisDetails.facialAnalysis?.authenticity || 'N/A'} 
                      {analysisResult.analysisDetails.facialAnalysis?.quality && ` (Quality: ${analysisResult.analysisDetails.facialAnalysis.quality})`}
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {analysisResult?.recommendations && Array.isArray(analysisResult.recommendations) && analysisResult.recommendations.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Recommendations:</h4>
                <ul className="list-disc list-inside space-y-1 text-gray-300 text-sm">
                  {analysisResult.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec || ''}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          {/* Grad-CAM Visualization */}
          {gradcamUrl && (
            <div className="mt-6 p-6 rounded-lg border-2 bg-gray-800/30 border-purple-500/30">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-white text-lg flex items-center gap-2">
                  <Eye size={20} className="text-purple-400" />
                  Grad-CAM Visualization
                </h4>
                <button
                  className="text-sm text-gray-400 hover:text-white transition-colors bg-transparent border-none p-0 m-0 cursor-pointer outline-none focus:outline-none focus:ring-0 shadow-none"
                  onClick={() => setShowGradcam(!showGradcam)}
                >
                  {showGradcam ? 'Hide' : 'Show'}
                </button>
              </div>
              {showGradcam && gradcamUrl && (
                <div className="relative">
                  <img 
                    src={gradcamUrl} 
                    alt="Grad-CAM Visualization" 
                    className="w-full max-w-2xl mx-auto rounded-lg border border-gray-700"
                    onError={(e) => {
                      console.error('Failed to load Grad-CAM image:', gradcamUrl);
                      setError('Failed to load Grad-CAM visualization image');
                      setGradcamUrl(null);
                      setShowGradcam(false);
                    }}
                  />
                  <p className="text-sm text-gray-400 mt-2 text-center">
                    Heat map showing which regions the model focuses on for its prediction
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center pt-4">
        <button 
          className={`group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-8 rounded-lg border border-cyan-500/30 transition-all duration-300 ${
            (isUploading || isAnalyzing) ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          onClick={image ? handleUpload : onButtonClick}
          disabled={isUploading || isAnalyzing}
        >
          <FileUp size={20} className="group-hover:translate-y-[-2px] transition-transform" />
          <span>{image ? 'Upload & Analyze' : 'Browse Image'}</span>
        </button>
        
        {analysisResult && (
          <>
            <button 
              className="group flex items-center gap-2 bg-gray-800/50 hover:bg-gray-700/50 text-white py-3 px-8 rounded-lg border border-gray-700 transition-all duration-300"
              onClick={() => {
                const report = JSON.stringify(analysisResult, null, 2);
                const blob = new Blob([report], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `deepfake-analysis-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <FileUp size={20} />
              <span>Download Report</span>
            </button>
            
            <button 
              className={`group flex items-center gap-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 py-3 px-8 rounded-lg border border-purple-500/30 transition-all duration-300 ${
                isGeneratingGradcam ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              onClick={handleGenerateGradcam}
              disabled={isGeneratingGradcam}
            >
              {isGeneratingGradcam ? (
                <RefreshCw size={20} className="animate-spin" />
              ) : (
                <Eye size={20} className="group-hover:translate-y-[-2px] transition-transform" />
              )}
              <span>{isGeneratingGradcam ? 'Generating...' : 'Generate Grad-CAM'}</span>
            </button>
          </>
        )}
        
        {image && (
          <button 
            className="group flex items-center gap-2 bg-red-900/20 hover:bg-red-900/30 text-red-400 py-3 px-6 rounded-lg border border-red-500/30 transition-all duration-300"
            onClick={handleClear}
          >
            <XCircle size={20} />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ImageUpload;