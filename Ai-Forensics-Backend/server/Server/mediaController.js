// Media upload/analysis business logic: audio, image, video

import mongoose from 'mongoose';
import Media from '../Tables/Media.js';

const mediaController = {
  async uploadMedia(userId, mediaType, fileUrl) {
    try {
      console.log('Uploading media:', { userId, mediaType, fileUrl });
      
      // Check if MongoDB is connected
      if (mongoose.connection.readyState !== 1) {
        console.warn('MongoDB not connected, skipping media save');
        // Return a mock media object for anonymous users when DB isn't connected
        return {
          _id: 'temp_' + Date.now(),
          type: mediaType,
          url: fileUrl,
          uploadedAt: new Date()
        };
      }
      
      // Only include user if it's a valid ObjectId (not 'anonymous')
      const mediaData = {
        type: mediaType,
        url: fileUrl
      };
      
      // Only add user if it's a valid ObjectId
      if (userId && userId !== 'anonymous' && mongoose.Types.ObjectId.isValid(userId)) {
        mediaData.user = userId;
      }
      
      try {
        const media = new Media(mediaData);
        await media.save();
        console.log('Media saved successfully:', media._id);
        return media;
      } catch (dbError) {
        // If DB save fails, still return the media object for analysis
        console.warn('Failed to save media to DB:', dbError.message);
        return {
          _id: 'temp_' + Date.now(),
          type: mediaType,
          url: fileUrl,
          uploadedAt: new Date()
        };
      }
    } catch (error) {
      console.error('Media upload error:', error);
      // Don't throw - return a temp object so analysis can still proceed
      return {
        _id: 'temp_' + Date.now(),
        type: mediaType,
        url: fileUrl,
        uploadedAt: new Date()
      };
    }
  },
  async analyzeMedia(fileUrl) {
    try {
      console.log('Analyzing media:', fileUrl);
      
      // For demo: return realistic analysis results
      const analysisResult = {
        isDeepFake: Math.random() < 0.3, // 30% chance of being deepfake for demo
        confidence: Math.random() * 0.4 + 0.6, // 60-100% confidence
        analysisDetails: {
          facialAnalysis: {
            landmarks: Math.random() > 0.5 ? 'Normal' : 'Anomalous',
            consistency: Math.random() * 0.3 + 0.7, // 70-100%
            quality: Math.random() > 0.3 ? 'High' : 'Medium'
          },
          audioAnalysis: {
            voicePattern: Math.random() > 0.4 ? 'Authentic' : 'Synthetic',
            frequency: Math.random() > 0.3 ? 'Natural' : 'Artificial'
          },
          metadataAnalysis: {
            creationDate: '2024-01-15',
            software: Math.random() > 0.5 ? 'Adobe Premiere' : 'Unknown',
            compression: Math.random() > 0.4 ? 'Normal' : 'Suspicious'
          },
          temporalAnalysis: {
            frameConsistency: Math.random() * 0.4 + 0.6,
            motionPatterns: Math.random() > 0.3 ? 'Natural' : 'Artificial'
          }
        },
        recommendations: [
          'Verify source authenticity',
          'Check for additional metadata',
          'Cross-reference with known databases'
        ],
        riskLevel: Math.random() > 0.7 ? 'High' : Math.random() > 0.4 ? 'Medium' : 'Low',
        timestamp: new Date().toISOString()
      };
      
      console.log('Analysis completed:', analysisResult);
      return analysisResult;
    } catch (error) {
      console.error('Media analysis error:', error);
      throw error;
    }
  },
  async getMediaByUser(userId) {
    try {
      console.log('Fetching media for user:', userId);
      const media = await Media.find({ user: userId }).sort({ uploadedAt: -1 });
      return media;
    } catch (error) {
      console.error('Get media error:', error);
      throw error;
    }
  }
};

export default mediaController;
