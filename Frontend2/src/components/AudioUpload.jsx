import React, { useState, useRef, useEffect } from 'react';
import { Player } from '@lottiefiles/react-lottie-player';
import { Mic, Upload, FileUp, RefreshCw, AlertCircle, CheckCircle, XCircle, FileAudio, Shield, ShieldAlert } from 'lucide-react';
import audioIcon from '../assets/audio.json';
import LoadingBar from './LoadingBar';
import { useProgress } from '../hooks/useProgress';
import { fetchModelStats } from '../services/dataService';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const AudioUpload = () => {
  const [audio, setAudio] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);
  const [modelStats, setModelStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const inputRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const abortControllerRef = useRef(null);
  
  // Use shared progress hook
  const { progress, isUploading, isAnalyzing, startProgress, switchToAnalysis, completeProgress, resetProgress } = useProgress({
    uploadSpeed: 2.0,
    analyzeSpeed: 1.0,
    interval: 200,
    maxProgress: 95
  });

  // Fetch model stats on mount
  useEffect(() => {
    const loadModelStats = async () => {
      try {
        setLoadingStats(true);
        const stats = await fetchModelStats('audio');
        setModelStats(stats);
      } catch (err) {
        console.error('Error loading model stats:', err);
      } finally {
        setLoadingStats(false);
      }
    };
    loadModelStats();
  }, []);

  // Handle audio drop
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
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.type === 'audio/flac' || file.type === 'audio/mp3')) {
      setAudio(file);
      setUploadStatus(null);
      setAnalysisResult(null);
      setError(null);
      
      // Create a URL for the audio file
      const fileURL = URL.createObjectURL(file);
      setAudioUrl(fileURL);
      if (audioRef.current) {
        audioRef.current.src = fileURL;
        audioRef.current.load();
      }
    } else if (file) {
      setUploadStatus('error');
      setError('Only MP3, WAV, or FLAC audio files are allowed!');
      setTimeout(() => {
        setUploadStatus(null);
        setError(null);
      }, 3000);
    }
  };

  // Handle browse audio button click
  const handleBrowse = (e) => {
    const selectedFile = e.target.files[0];
    processFile(selectedFile);
  };

  // Open file dialog
  const onButtonClick = () => {
    inputRef.current.click();
  };

  // Toggle audio playback
  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Handle audio playback events
  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  // Handle audio upload and analysis
  const handleUpload = async () => {
    if (!audio) return;
    
    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new abort controller
    abortControllerRef.current = new AbortController();
    
    setUploadStatus(null);
    setError(null);
    setAnalysisResult(null);
    
    // Start progress
    startProgress('upload');
    
    try {
      const formData = new FormData();
      formData.append('file', audio);
      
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
      
      // Safely check for errors in response
      if (data?.analysis?.error) {
        throw new Error(data.analysis.error);
      }
      
      // Safely set analysis result
      if (data?.analysis) {
        setAnalysisResult(data.analysis);
      } else {
        throw new Error('No analysis result received from server');
      }
      setUploadStatus('success');
      completeProgress();
    } catch (err) {
      // Don't show error if it was aborted
      if (err.name === 'AbortError') {
        return;
      }
      console.error('Upload error:', err);
      resetProgress();
      setError(err.message || 'Failed to upload and analyze audio');
      setUploadStatus('error');
      setTimeout(() => {
        setUploadStatus(null);
        setError(null);
      }, 5000);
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
    setAudio(null);
    setAudioUrl(null);
    setUploadStatus(null);
    setAnalysisResult(null);
    setError(null);
    resetProgress();
    setIsPlaying(false);
    
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  // Format seconds to mm:ss
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="flex flex-col">
      {/* Section Title */}
      <div className="text-center mb-8">
        <div className="inline-block relative">
          <h2 className="text-3xl md:text-3xl font-bold">Audio Analysis</h2>
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
        </div>
        <p className="text-gray-300 mt-8 max-w-2xl mx-auto">
          Upload an audio file to detect AI-generated speech or deepfake voice modifications. Our system will analyze voice patterns and authenticity.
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
          <div className="p-6 rounded-lg border-2 bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={24} className="text-cyan-400" />
              <h3 className="text-xl font-bold text-cyan-300">Model Information</h3>
            </div>
            <div className="space-y-4">
              {Object.values(modelStats).map((stats, idx) => (
                <div key={idx} className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Model Architecture</p>
                    <p className="text-white font-semibold">{stats.name || 'N/A'}</p>
                    <p className="text-gray-300 text-sm mt-1">{stats.architecture || 'N/A'}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gray-800/50 p-3 rounded">
                      <p className="text-xs text-gray-400 mb-1">Accuracy</p>
                      <p className="text-lg font-bold text-green-400">{stats.accuracyValue || stats.accuracy || 'N/A'}</p>
                    </div>
                    <div className="bg-gray-800/50 p-3 rounded">
                      <p className="text-xs text-gray-400 mb-1">F1 Score</p>
                      <p className="text-lg font-bold text-cyan-400">{stats.f1Score || 'N/A'}</p>
                    </div>
                    <div className="bg-gray-800/50 p-3 rounded">
                      <p className="text-xs text-gray-400 mb-1">Precision</p>
                      <p className="text-lg font-bold text-blue-400">{stats.precision || 'N/A'}</p>
                    </div>
                  </div>
                  {stats.techniques && stats.techniques.length > 0 && (
                    <div className="pt-4 border-t border-gray-700/50">
                      <p className="text-sm text-gray-400 mb-2">Detection Techniques:</p>
                      <div className="flex flex-wrap gap-2">
                        {stats.techniques.map((technique, idx) => (
                          <span key={idx} className="px-3 py-1 bg-cyan-500/10 text-cyan-300 text-xs rounded-full border border-cyan-500/30">
                            {technique}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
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
        <div className="flex flex-col items-center space-y-2">
          {audio ? (
            <div className="flex flex-col items-center">
              <div className="mb-4 bg-cyan-500/10 p-3 rounded-full">
                <FileAudio size={32} className="text-cyan-400" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-semibold text-cyan-300 mb-2">Audio Selected</h3>
                <p className="text-gray-300">{audio.name}</p>
                <p className="text-gray-400 text-sm mt-1">{(audio.size / (1024 * 1024)).toFixed(2)} MB</p>
                
                {/* Audio Player */}
                <div className="mt-6 w-full">
                  <audio 
                    ref={audioRef}
                    onEnded={handleAudioEnded}
                    className="hidden"
                  />
                  <button 
                    onClick={togglePlayback}
                    className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-2 px-4 rounded-lg border border-cyan-500/30 transition-all duration-300 mx-auto"
                  >
                    {isPlaying ? (
                      <>
                        <span className="w-3 h-3 bg-cyan-400"></span>
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Mic size={16} className="group-hover:animate-pulse" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <Player
                autoplay
                loop
                src={audioIcon}
                style={{ height: '120px', width: '120px' }}
                className="opacity-80"
              />
              <h3 className="text-xl font-semibold text-white">Drag & Drop Audio Here</h3>
              <p className="text-gray-400 text-center max-w-md">
                Upload MP3, WAV, or FLAC audio files for analysis. Max file size: 25MB
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".mp3, .wav, .flac"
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
          <span>Only MP3, WAV, or FLAC audio files are allowed!</span>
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
            analysisResult?.isDeepFake 
              ? 'bg-red-900/20 border-red-500/30' 
              : 'bg-green-900/20 border-green-500/30'
          }`}>
            <div className="flex items-center gap-3 mb-4">
              {analysisResult?.isDeepFake ? (
                <ShieldAlert size={32} className="text-red-400" />
              ) : (
                <Shield size={32} className="text-green-400" />
              )}
              <div>
                <h3 className="text-2xl font-bold text-white">
                  {analysisResult?.prediction === 'FAKE' ? 'DeepFake Audio Detected' : 'Authentic Audio'}
                </h3>
                <p className="text-gray-300">
                  Confidence: {analysisResult?.confidence ? `${(analysisResult.confidence * 100).toFixed(1)}%` : 'N/A'}
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-800/50 p-3 rounded">
                <p className="text-gray-400 text-sm">Real Probability</p>
                <p className="text-2xl font-bold text-green-400">
                  {analysisResult?.probability_real ? `${(analysisResult.probability_real * 100).toFixed(1)}%` : 'N/A'}
                </p>
              </div>
              <div className="bg-gray-800/50 p-3 rounded">
                <p className="text-gray-400 text-sm">Fake Probability</p>
                <p className="text-2xl font-bold text-red-400">
                  {analysisResult?.probability_fake ? `${(analysisResult.probability_fake * 100).toFixed(1)}%` : 'N/A'}
                </p>
              </div>
            </div>
            
            {analysisResult?.analysisDetails?.audioAnalysis && (
              <div className="mb-4 bg-gray-800/30 p-3 rounded text-sm">
                <p className="text-gray-300">
                  <span className="font-semibold">Voice Pattern:</span>{' '}
                  {analysisResult.analysisDetails.audioAnalysis?.voicePattern || 'N/A'}
                </p>
                <p className="text-gray-300 mt-1">
                  <span className="font-semibold">Frequency:</span>{' '}
                  {analysisResult.analysisDetails.audioAnalysis?.frequency || 'N/A'}
                </p>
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
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center pt-4">
        <button 
          className={`group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-8 rounded-lg border border-cyan-500/30 transition-all duration-300 ${
            (isUploading || isAnalyzing) ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          onClick={audio ? handleUpload : onButtonClick}
          disabled={isUploading || isAnalyzing}
        >
          <FileUp size={20} className="group-hover:translate-y-[-2px] transition-transform" />
          <span>{audio ? 'Upload & Analyze' : 'Browse Audio'}</span>
        </button>
        
        {analysisResult && (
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
        )}
        
        {audio && (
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

export default AudioUpload;