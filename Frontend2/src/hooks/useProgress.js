import { useState, useEffect, useRef } from 'react';

/**
 * Custom hook for consistent progress bar behavior across all upload screens
 * @param {Object} options - Configuration options
 * @param {number} options.uploadSpeed - Progress increment during upload (default: 2.5)
 * @param {number} options.analyzeSpeed - Progress increment during analysis (default: 1.5)
 * @param {number} options.interval - Update interval in ms (default: 100)
 * @param {number} options.maxProgress - Maximum progress before completion (default: 95)
 * @returns {Object} Progress state and controls
 */
export const useProgress = ({
  uploadSpeed = 2.5,
  analyzeSpeed = 1.5,
  interval = 100,
  maxProgress = 95
} = {}) => {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const progressIntervalRef = useRef(null);

  // Start progress simulation
  const startProgress = (phase = 'upload') => {
    // Clear any existing interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    setIsUploading(phase === 'upload');
    setIsAnalyzing(phase === 'analyze');
    setProgress(0);

    // Start progress simulation
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= maxProgress) {
          return maxProgress;
        }
        const increment = phase === 'upload' ? uploadSpeed : analyzeSpeed;
        return Math.min(prev + increment, maxProgress);
      });
    }, interval);
  };

  // Switch to analysis phase
  const switchToAnalysis = () => {
    setIsUploading(false);
    setIsAnalyzing(true);
    // Progress continues with analyze speed
  };

  // Complete progress
  const completeProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(100);
    // Reset after a delay
    setTimeout(() => {
      setIsUploading(false);
      setIsAnalyzing(false);
      setProgress(0);
    }, 1000);
  };

  // Reset progress
  const resetProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(0);
    setIsUploading(false);
    setIsAnalyzing(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  return {
    progress,
    isUploading,
    isAnalyzing,
    startProgress,
    switchToAnalysis,
    completeProgress,
    resetProgress
  };
};

