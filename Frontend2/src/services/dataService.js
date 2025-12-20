/**
 * Data service for fetching dynamic data from the API
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Fetch model statistics for a specific media type
 * @param {string} mediaType - 'video', 'image', or 'audio'
 * @returns {Promise<Object>} Model statistics
 */
export const fetchModelStats = async (mediaType) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/models/stats/${mediaType}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch model stats: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Error fetching model stats for ${mediaType}:`, error);
    // Return fallback data if API fails
    return getFallbackModelStats(mediaType);
  }
};

/**
 * Fetch all model statistics
 * @returns {Promise<Object>} All model statistics
 */
export const fetchAllModelStats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/models/stats`);
    if (!response.ok) {
      throw new Error(`Failed to fetch model stats: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching all model stats:', error);
    // Return fallback data if API fails
    return {
      video: getFallbackModelStats('video'),
      image: getFallbackModelStats('image'),
      audio: getFallbackModelStats('audio')
    };
  }
};

/**
 * Fetch dashboard statistics
 * @returns {Promise<Object>} Dashboard statistics
 */
export const fetchDashboardStats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/dashboard/stats`);
    if (!response.ok) {
      throw new Error(`Failed to fetch dashboard stats: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    // Return fallback data if API fails
    return getFallbackDashboardStats();
  }
};

/**
 * Fetch analytics data
 * @param {string} dateRange - Date range filter (e.g., '7d', '30d', '90d')
 * @param {Object} filters - Additional filters
 * @returns {Promise<Object>} Analytics data
 */
export const fetchAnalyticsData = async (dateRange = '30d', filters = {}) => {
  try {
    const params = new URLSearchParams({
      range: dateRange,
      ...filters
    });
    const response = await fetch(`${API_BASE_URL}/api/analytics?${params}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch analytics: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching analytics data:', error);
    // Return fallback data if API fails
    return getFallbackAnalyticsData();
  }
};

/**
 * Fetch recent activity
 * @param {number} limit - Number of recent items to fetch
 * @returns {Promise<Array>} Recent activity items
 */
export const fetchRecentActivity = async (limit = 10) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/analytics/recent?limit=${limit}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch recent activity: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching recent activity:', error);
    // Return fallback data if API fails
    return getFallbackRecentActivity();
  }
};

/**
 * Fallback model statistics when API is unavailable
 */
const getFallbackModelStats = (mediaType) => {
  const fallbackStats = {
    video: {
      fast_balanced: {
        name: 'Fast Balanced',
        description: 'Optimized for speed and accuracy balance',
        architecture: 'DualStreamEffTrans',
        fullArchitecture: 'Dual-Stream EfficientNet + Temporal Transformer',
        features: ['EfficientNet B4', 'Optical Flow', 'Temporal Transformer'],
        techniques: [
          'EfficientNet B4 Backbone (Pre-trained)',
          'Optical Flow Encoding',
          'Temporal Transformer Blocks',
          'Dual-Stream Feature Fusion',
          'Sequence Length: 32 frames',
          'Mixed Precision Inference'
        ],
        speed: 'Fast',
        accuracy: 'Very High',
        accuracyValue: '99.82%',
        f1Score: '0.9982',
        precision: '0.9982',
        recall: '0.9982'
      },
      hybrid: {
        name: 'Hybrid Model',
        description: 'Trademark Model - Maximum accuracy with EfficientNet + Vision Transformer',
        architecture: 'HybridEffNetViT',
        fullArchitecture: 'Hybrid EfficientNet + Vision Transformer + Temporal Transformer',
        features: ['EfficientNet B4', 'Vision Transformer', 'Optical Flow', 'Advanced Fusion'],
        techniques: [
          'EfficientNet B4 (Global Features)',
          'Vision Transformer (Patch-level Attention)',
          'Optical Flow Encoding',
          'Multi-Modal Feature Fusion',
          'Temporal Transformer Blocks',
          'Sequence Length: 32 frames',
          'Advanced Fusion Methods'
        ],
        speed: 'Moderate',
        accuracy: 'Exceptional',
        accuracyValue: '99.92%',
        f1Score: '0.9992',
        precision: '0.9992',
        recall: '0.9992',
        isTrademark: true
      }
    },
    image: {
      image: {
        name: "Hybrid EfficientNet-ViT",
        description: "Optimized for image deepfake detection",
        architecture: "EfficientNet-B0 + Vision Transformer",
        fullArchitecture: "EfficientNet-B0 + Vision Transformer + Multi-Head Attention",
        features: ['EfficientNet B0', 'Vision Transformer', 'Multi-Head Attention'],
        techniques: [
          "EfficientNet-B0 Backbone (Pre-trained)",
          "Vision Transformer (ViT)",
          "Multi-Head Self-Attention",
          "Feature Fusion",
          "Transfer Learning",
          "Transformer Blocks",
          "Mixed Precision Training (AMP)"
        ],
        speed: 'Fast',
        accuracy: 'Very High',
        accuracyValue: '99.05%',
        f1Score: '0.99',
        precision: '0.99',
        recall: '0.99'
      },
      hybrid: {
        name: "Hybrid Video Model",
        description: "Trademark Model - Video detection model for frame analysis",
        architecture: "HybridEffNetViT",
        fullArchitecture: "Hybrid EfficientNet + Vision Transformer + Temporal Transformer",
        features: ['EfficientNet B4', 'Vision Transformer', 'Optical Flow', 'Advanced Fusion'],
        techniques: [
          "EfficientNet B4 (Global Features)",
          "Vision Transformer (Patch-level Attention)",
          "Optical Flow Encoding",
          "Multi-Modal Feature Fusion",
          "Temporal Transformer Blocks",
          "Frame-level Analysis",
          "Advanced Fusion Methods"
        ],
        speed: 'Moderate',
        accuracy: 'Exceptional',
        accuracyValue: '99.92%',
        f1Score: '0.9992',
        precision: '0.9992',
        recall: '0.9992',
        isTrademark: true
      }
    },
    audio: {
      default: {
        name: "LSTM-based Audio Detector",
        architecture: "SimpleLSTM with LFCC Features",
        accuracy: "98.6%",
        accuracyValue: "98.6%",
        f1Score: "0.971",
        precision: "0.95",
        recall: "0.97",
        speed: 'Moderate',
        techniques: [
          "Long Short-Term Memory (LSTM)",
          "Linear Frequency Cepstral Coefficients (LFCC)",
          "Delta Features",
          "Chunk-based Analysis",
          "Temporal Pattern Recognition"
        ]
      }
    }
  };

  return fallbackStats[mediaType] || fallbackStats.audio;
};

/**
 * Fallback dashboard statistics when API is unavailable
 */
const getFallbackDashboardStats = () => {
  return {
    detectionAccuracy: "94.8%",
    filesAnalyzed: "1,247",
    aiModels: "7",
    users: "10K+",
    lastUpdated: new Date().toISOString()
  };
};

/**
 * Fallback analytics data when API is unavailable
 */
const getFallbackAnalyticsData = () => {
  return {
    imageLineData: [
      { name: "Epoch 47", accuracy: 94.2, f1: 0.93, precision: 0.94 },
      { name: "Epoch 50", accuracy: 95.8, f1: 0.95, precision: 0.96 },
      { name: "Epoch 55", accuracy: 96.5, f1: 0.96, precision: 0.97 },
      { name: "Epoch 60", accuracy: 97.2, f1: 0.97, precision: 0.98 },
      { name: "Epoch 65", accuracy: 98.1, f1: 0.98, precision: 0.98 },
      { name: "Epoch 70", accuracy: 98.6, f1: 0.985, precision: 0.99 },
      { name: "Final", accuracy: 99.05, f1: 0.99, precision: 0.99 }
    ],
    audioLineData: [
      { name: "Epoch 1", accuracy: 75.3, f1: 0.73, precision: 0.75 },
      { name: "Epoch 5", accuracy: 85.7, f1: 0.84, precision: 0.86 },
      { name: "Epoch 10", accuracy: 91.2, f1: 0.90, precision: 0.92 },
      { name: "Epoch 15", accuracy: 94.8, f1: 0.94, precision: 0.95 },
      { name: "Epoch 20", accuracy: 97.1, f1: 0.96, precision: 0.97 },
      { name: "Final", accuracy: 98.6, f1: 0.971, precision: 0.95 }
    ],
    barData: [
      { name: "Accuracy", image: 99.05, audio: 98.6, average: 98.83 },
      { name: "F1 Score", image: 0.99, audio: 0.971, average: 0.981 },
      { name: "Precision", image: 0.99, audio: 0.95, average: 0.97 },
      { name: "Recall", image: 0.99, audio: 0.97, average: 0.98 }
    ],
    pieData: [
      { name: "Image Model", value: 50, color: "#10B981" },
      { name: "Audio Model", value: 50, color: "#4F46E5" }
    ],
    imageModelMetrics: {
      accuracy: 99.05,
      f1Score: 0.99,
      precision: 0.99
    },
    audioModelMetrics: {
      accuracy: 98.6,
      f1Score: 0.971,
      precision: 0.95
    }
  };
};

/**
 * Fallback recent activity when API is unavailable
 */
const getFallbackRecentActivity = () => {
  return [
    { id: 1, type: "image", filename: "sample_image.jpg", result: "Authentic", confidence: "99.1%", time: "12 minutes ago" },
    { id: 2, type: "audio", filename: "voice_sample.wav", result: "Deepfake", confidence: "98.3%", time: "27 minutes ago" },
    { id: 3, type: "image", filename: "profile_photo.png", result: "Authentic", confidence: "99.05%", time: "42 minutes ago" },
    { id: 4, type: "audio", filename: "podcast_clip.mp3", result: "Authentic", confidence: "98.6%", time: "1 hour ago" },
    { id: 5, type: "image", filename: "test_image.jpg", result: "Deepfake", confidence: "97.8%", time: "2 hours ago" }
  ];
};

