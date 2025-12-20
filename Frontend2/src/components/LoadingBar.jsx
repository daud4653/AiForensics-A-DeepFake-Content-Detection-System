import React from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Consistent loading bar component used across all screens
 * @param {boolean} isUploading - Whether file is being uploaded
 * @param {boolean} isAnalyzing - Whether analysis is in progress
 * @param {number} progress - Progress percentage (0-100)
 * @param {string} uploadText - Custom text for upload phase (optional)
 * @param {string} analyzeText - Custom text for analysis phase (optional)
 */
const LoadingBar = ({ 
  isUploading = false, 
  isAnalyzing = false, 
  progress = 0,
  uploadText = 'Uploading...',
  analyzeText = 'Analyzing with AI...'
}) => {
  if (!isUploading && !isAnalyzing) {
    return null;
  }

  const displayText = isUploading ? uploadText : analyzeText;
  const displayProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <div className="w-full mt-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700/50">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-cyan-300">
          {displayText} {Math.round(displayProgress)}%
        </span>
        <RefreshCw size={18} className="text-cyan-400 animate-spin" />
      </div>
      <div className="w-full bg-gray-900/50 rounded-full h-2 overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-cyan-400 rounded-full transition-all duration-300 ease-out shadow-lg shadow-cyan-500/50"
          style={{ width: `${displayProgress}%` }}
        ></div>
      </div>
    </div>
  );
};

export default LoadingBar;

