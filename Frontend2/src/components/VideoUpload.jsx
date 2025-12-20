import React, { useState, useRef, useEffect } from 'react';
import { Player } from '@lottiefiles/react-lottie-player';
import { Video, Upload, FileUp, RefreshCw, AlertCircle, CheckCircle, XCircle, Play, Pause, FileVideo, Shield, ShieldAlert, Zap, Cpu, Eye } from 'lucide-react';
import videoIcon from '../assets/video.json';
import LoadingBar from './LoadingBar';
import { useProgress } from '../hooks/useProgress';
import { fetchModelStats } from '../services/dataService';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Icon mapping for model stats
const ICON_MAP = {
  Zap,
  Cpu
};

const VideoUpload = () => {
  const [video, setVideo] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);
  const [selectedModel, setSelectedModel] = useState('hybrid');
  const [gradcamUrl, setGradcamUrl] = useState(null);
  const [isGeneratingGradcam, setIsGeneratingGradcam] = useState(false);
  const [showGradcam, setShowGradcam] = useState(false);
  const [modelStats, setModelStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  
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
        const stats = await fetchModelStats('video');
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

  // Handle video drop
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
    if (file && (file.type === 'video/mp4' || file.type === 'video/x-matroska' || file.type === 'video/avi' || file.type === 'video/quicktime')) {
      setVideo(file);
      setUploadStatus(null);
      setAnalysisResult(null);
      setError(null);
      
      // Create a URL for the video file
      const fileURL = URL.createObjectURL(file);
      setVideoUrl(fileURL);
      
      if (videoRef.current) {
        videoRef.current.src = fileURL;
        videoRef.current.load();
      }
    } else if (file) {
      setUploadStatus('error');
      setError('Only MP4, AVI, MKV, or MOV video files are allowed!');
      setTimeout(() => {
        setUploadStatus(null);
        setError(null);
      }, 3000);
    }
  };

  // Handle browse video button click
  const handleBrowse = (e) => {
    const selectedFile = e.target.files[0];
    processFile(selectedFile);
  };

  // Open file dialog
  const onButtonClick = () => {
    inputRef.current.click();
  };

  // Toggle video playback
  const togglePlayback = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Handle metadata loaded
  const handleMetadataLoaded = () => {
    if (videoRef.current) {
      setVideoDuration(videoRef.current.duration);
    }
  };

  // Handle time update
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Handle video end
  const handleVideoEnd = () => {
    setIsPlaying(false);
  };

  // Format seconds to mm:ss
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle video upload and analysis
  const handleUpload = async () => {
    if (!video) return;
    
    setError(null);
    setUploadStatus(null);
    setAnalysisResult(null);
    setGradcamUrl(null);
    setShowGradcam(false);
    
    // Start progress
    startProgress('upload');
    
    try {
      const formData = new FormData();
      formData.append('file', video);
      formData.append('modelType', selectedModel);
      
      const response = await fetch(`${API_BASE_URL}/api/media/analyze`, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type header - let browser set it with boundary for FormData
      });
      
      // Switch to analysis phase
      switchToAnalysis();
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to analyze video');
      }
      
      const result = await response.json();
      setAnalysisResult(result);
      setUploadStatus('success');
      completeProgress();
      
    } catch (err) {
      resetProgress();
      
      // Provide more specific error messages
      let errorMessage = 'Failed to analyze video';
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        errorMessage = `Cannot connect to server. Please ensure the backend is running at ${API_BASE_URL}`;
      } else if (err.name === 'NetworkError' || err.message.includes('Failed to fetch')) {
        errorMessage = `Network error: Cannot reach server at ${API_BASE_URL}. Please check if the backend server is running.`;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setUploadStatus('error');
      console.error('Video analysis error:', err);
      
      setTimeout(() => {
        setUploadStatus(null);
        setError(null);
      }, 5000);
    }
  };
  
  // Handle Grad-CAM generation
  const handleGenerateGradcam = async () => {
    if (!video) {
      setError('Please select a video first');
      return;
    }
    
    if (!analysisResult) {
      setError('Please analyze a video first before generating Grad-CAM');
      return;
    }
    
    setIsGeneratingGradcam(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', video);
      formData.append('modelType', selectedModel);
      
      const response = await fetch(`${API_BASE_URL}/api/media/gradcam`, {
        method: 'POST',
        body: formData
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
    setVideo(null);
    setVideoUrl(null);
    setUploadStatus(null);
    setAnalysisResult(null);
    setError(null);
    setGradcamUrl(null);
    setShowGradcam(false);
    setIsGeneratingGradcam(false);
    resetProgress();
    setIsPlaying(false);
    setCurrentTime(0);
    setVideoDuration(0);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = '';
    }
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  // Handle seek
  const handleSeek = (e) => {
    const seekTime = (e.nativeEvent.offsetX / e.target.clientWidth) * videoDuration;
    if (videoRef.current) {
      videoRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  };

  return (
    <div className="flex flex-col space-y-2">
      {/* Section Title */}
      <div className="text-center mb-8">
        <div className="inline-block relative">
          <h2 className="text-3xl md:text-3xl font-bold">Video Analysis</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
        <p className="text-gray-300 mt-8 max-w-2xl mx-auto">
          Upload a video to analyze for deepfake detection using our advanced AI models.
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
        <div className="flex flex-col items-center space-y-6 w-full">
          {video ? (
            <div className="flex flex-col items-center w-full max-w-lg">
              <div className="mb-4 bg-cyan-500/10 p-3 rounded-full">
                <FileVideo size={30} className="text-cyan-400" />
              </div>
              <div className="text-center w-full">
                <h3 className="text-xl font-semibold text-cyan-300 mb-2">Video Selected</h3>
                <p className="text-gray-300">{video.name}</p>
                <p className="text-gray-400 text-sm mb-4">{(video.size / (1024 * 1024)).toFixed(2)} MB</p>
                
                {/* Video Player */}
                <div className="relative w-full rounded-lg overflow-hidden bg-black border border-gray-700 mb-4">
                  <video
                    ref={videoRef}
                    className="w-full"
                    onLoadedMetadata={handleMetadataLoaded}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={handleVideoEnd}
                  />
                  <div className="absolute inset-0 flex items-center justify-center" onClick={togglePlayback}>
                    {!isPlaying && (
                      <div className="p-3 bg-cyan-500/20 rounded-full backdrop-blur-sm border border-cyan-500/30">
                        <Play size={24} className="text-cyan-400" />
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Video Controls */}
                <div className="w-full space-y-2">
                  <div 
                    className="w-full h-2 bg-gray-800 rounded-full cursor-pointer relative" 
                    onClick={handleSeek}
                  >
                    <div 
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                      style={{ width: `${(currentTime / videoDuration) * 100 || 0}%` }}
                    ></div>
                  </div>
                  
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(videoDuration)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <Player
                autoplay
                loop
                src={videoIcon}
                style={{ height: '120px', width: '120px' }}
                className="opacity-80"
              />
              <h3 className="text-xl font-semibold text-white">Upload Video for Analysis</h3>
              <p className="text-gray-400 text-center max-w-md">
                Upload MP4, AVI, MKV, or MOV videos for analysis. Max file size: 100MB
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".mp4, .avi, .mkv, .mov, video/mp4, video/x-matroska, video/avi, video/quicktime"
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
          <span>Only MP4, AVI, or MKV video files are allowed!</span>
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
                  {analysisResult.prediction === 'FAKE' ? 'DeepFake Video Detected' : 'Authentic Video'}
                </h3>
              </div>
            </div>
            
            
            {/* Model Info */}
            {analysisResult.modelType && (
              <div className="mb-4 p-3 bg-gray-800/30 rounded text-sm">
                <p className="text-gray-300">
                  <span className="font-semibold">Model Used:</span>{' '}
                  <span className="text-cyan-400">{modelStats?.[analysisResult.modelType]?.name || analysisResult.modelType}</span>
                </p>
                {analysisResult.modelStats && (
                  <>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">Architecture:</span>{' '}
                      {analysisResult.modelStats.architecture}
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">Sequence Length:</span>{' '}
                      {analysisResult.modelStats.sequenceLength} frames
                    </p>
                  </>
                )}
              </div>
            )}
            
            {analysisResult.analysisDetails && (
              <div className="mb-4 space-y-2">
                {analysisResult.analysisDetails.temporalAnalysis && (
                  <div className="bg-gray-800/30 p-3 rounded text-sm">
                    <p className="text-gray-300">
                      <span className="font-semibold">Temporal Consistency:</span>{' '}
                      {(analysisResult.analysisDetails.temporalAnalysis.frameConsistency * 100).toFixed(1)}%
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">Motion Patterns:</span>{' '}
                      {analysisResult.analysisDetails.temporalAnalysis.motionPatterns}
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">Frames Analyzed:</span>{' '}
                      {analysisResult.analysisDetails.temporalAnalysis.framesAnalyzed}
                    </p>
                  </div>
                )}
                {analysisResult.analysisDetails.metadataAnalysis && (
                  <div className="bg-gray-800/30 p-3 rounded text-sm">
                    <p className="text-gray-300">
                      <span className="font-semibold">Duration:</span>{' '}
                      {analysisResult.analysisDetails.metadataAnalysis.duration}
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">Resolution:</span>{' '}
                      {analysisResult.analysisDetails.metadataAnalysis.resolution}
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">FPS:</span>{' '}
                      {parseFloat(analysisResult.analysisDetails.metadataAnalysis.fps).toFixed(2)}
                    </p>
                    <p className="text-gray-300 mt-1">
                      <span className="font-semibold">File Size:</span>{' '}
                      {(analysisResult.analysisDetails.metadataAnalysis.fileSize / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {analysisResult.recommendations && analysisResult.recommendations.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Recommendations:</h4>
                <ul className="list-disc list-inside space-y-1 text-gray-300 text-sm">
                  {analysisResult.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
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
                    Heat map showing which regions the model focuses on for its prediction (middle frame)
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
          onClick={video ? handleUpload : onButtonClick}
          disabled={isUploading || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <RefreshCw size={20} className="animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : isUploading ? (
            <>
              <RefreshCw size={20} className="animate-spin" />
              <span>Uploading...</span>
            </>
          ) : video ? (
            <>
              <FileUp size={20} className="group-hover:translate-y-[-2px] transition-transform" />
              <span>Analyze Video with {modelStats?.[selectedModel]?.name || 'Selected Model'}</span>
            </>
          ) : (
            <>
              <Upload size={20} className="group-hover:translate-y-[-2px] transition-transform" />
              <span>Browse Video</span>
            </>
          )}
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
        
        {video && (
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

export default VideoUpload;