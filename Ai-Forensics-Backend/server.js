import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { connectDB, mongoose } from './db.js';
import authController from './server/Server/authController.js';
import blogController from './server/Server/blogController.js';
import mediaController from './server/Server/mediaController.js';
import supportController from './server/Server/supportController.js';
import userController from './server/Server/userController.js';
import { runImageInference, runAudioInference, runImageGradCAM, runVideoInference, runVideoGradCAM } from './inference_service/inferenceService.js';

dotenv.config();
console.log('Environment variables loaded:');
console.log('MONGO_URI:', process.env.MONGO_URI ? 'Found' : 'Not found');
console.log('PORT:', process.env.PORT || 'Not found');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images, audio, and video
    const allowedTypes = /jpeg|jpg|png|gif|mp3|wav|flac|mp4|avi|mkv|mov/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, audio, and video files are allowed.'));
    }
  }
});

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

// Logging middleware (reduced verbosity to prevent crashes)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  // Only log body for non-file upload requests to avoid memory issues
  if (req.method !== 'POST' || !req.path.includes('/upload')) {
    if (req.body && Object.keys(req.body).length > 0) {
      console.log('Body keys:', Object.keys(req.body));
    }
  }
  next();
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!', timestamp: new Date().toISOString() });
});

// Database health check
app.get('/api/health', async (req, res) => {
  try {
    const mongoose = await import('mongoose');
    const connectionState = mongoose.default.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };
    
    res.json({
      status: 'ok',
      database: states[connectionState],
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Auth routes
app.post('/api/auth/login', async (req, res) => {
  try {
    console.log('Login request received:', req.body);
    
    // Validate request body
    if (!req.body.email || !req.body.password) {
      console.error('Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = await authController.login(req.body.email, req.body.password);
    console.log('Login successful for user:', user.email);
    res.json(user);
  } catch (err) {
    console.error('Login error:', err);
    res.status(400).json({ error: err.message });
  }
});
app.post('/api/auth/register', async (req, res) => {
  try {
    console.log('Register request received:', req.body);
    
    // Validate request body
    if (!req.body.name || !req.body.email || !req.body.password) {
      console.error('Missing required fields');
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    
    const user = await authController.register(req.body);
    console.log('Registration successful for user:', user.email);
    res.json(user);
  } catch (err) {
    console.error('Registration error:', err);
    res.status(400).json({ error: err.message });
  }
});
app.post('/api/auth/google', async (req, res) => {
  try {
    console.log('Google auth request received:', req.body);
    
    if (!req.body.token) {
      console.error('No token provided');
      return res.status(400).json({ error: 'No Google token provided' });
    }
    
    const user = await authController.googleSignIn(req.body.token);
    console.log('Google auth successful for user:', user.email);
    res.json(user);
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(400).json({ error: err.message });
  }
});
app.post('/api/auth/reset', async (req, res) => {
  try {
    await authController.resetPassword(req.body.email);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Blog routes
app.get('/api/blogs', async (req, res) => {
  try {
    console.log('Blogs request received');
    const blogs = await blogController.getBlogs();
    res.json(blogs);
  } catch (err) {
    console.error('Get blogs error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/blogs/:id', async (req, res) => {
  try {
    console.log('Get blog by ID request:', req.params.id);
    const blog = await blogController.getBlogById(req.params.id);
    if (!blog) return res.status(404).json({ error: 'Blog not found' });
    res.json(blog);
  } catch (err) {
    console.error('Get blog by ID error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/blogs', async (req, res) => {
  try {
    console.log('Create blog request:', req.body);
    const { title, content, author } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }
    
    const blog = await blogController.createBlog({ title, content, author });
    res.status(201).json(blog);
  } catch (err) {
    console.error('Create blog error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/blogs/:id', async (req, res) => {
  try {
    console.log('Update blog request:', req.params.id, req.body);
    const blog = await blogController.updateBlog(req.params.id, req.body);
    res.json(blog);
  } catch (err) {
    console.error('Update blog error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/blogs/:id', async (req, res) => {
  try {
    console.log('Delete blog request:', req.params.id);
    const result = await blogController.deleteBlog(req.params.id);
    res.json(result);
  } catch (err) {
    console.error('Delete blog error:', err);
    res.status(400).json({ error: err.message });
  }
});

// Media routes with file upload
app.post('/api/media/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    console.log('Media upload request:', {
      filename: req.file.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });
    
    const userId = req.body.userId || 'anonymous';
    const fileUrl = `/uploads/${req.file.filename}`;
    
    // Determine media type from mimetype
    let mediaType = 'unknown';
    if (req.file.mimetype.startsWith('image/')) {
      mediaType = 'image';
    } else if (req.file.mimetype.startsWith('audio/')) {
      mediaType = 'audio';
    } else if (req.file.mimetype.startsWith('video/')) {
      mediaType = 'video';
    }
    
    const media = await mediaController.uploadMedia(userId, mediaType, fileUrl);
    res.json(media);
  } catch (err) {
    console.error('Media upload error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/media/analyze', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    console.log('Media analysis request:', {
      filename: req.file.filename,
      mimetype: req.file.mimetype
    });
    
    const filePath = req.file.path;
    let result;
    
    // Get model type from request body (default to fast_balanced for video)
    const modelType = req.body.modelType || 'fast_balanced';
    
    // Determine media type and run appropriate inference
    if (req.file.mimetype.startsWith('image/')) {
      result = await runImageInference(filePath);
    } else if (req.file.mimetype.startsWith('audio/')) {
      result = await runAudioInference(filePath);
    } else if (req.file.mimetype.startsWith('video/')) {
      // Validate model type for video
      if (modelType !== 'fast_balanced' && modelType !== 'hybrid') {
        return res.status(400).json({ error: 'Invalid model type. Must be "fast_balanced" or "hybrid"' });
      }
      result = await runVideoInference(filePath, modelType);
    } else {
      return res.status(400).json({ error: 'Unsupported file type' });
    }
    
    // Add file URL to result
    result.fileUrl = `/uploads/${req.file.filename}`;
    result.fileName = req.file.originalname;
    
    res.json(result);
  } catch (err) {
    console.error('Media analysis error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/media/user/:userId', async (req, res) => {
  try {
    console.log('Get user media request:', req.params.userId);
    const media = await mediaController.getMediaByUser(req.params.userId);
    res.json(media);
  } catch (err) {
    console.error('Get user media error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/media/upload-and-analyze', upload.single('file'), async (req, res) => {
  let media = null;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    console.log('Upload and analyze request:', {
      filename: req.file.filename,
      mimetype: req.file.mimetype
    });
    
    const userId = req.body.userId || 'anonymous';
    const filePath = req.file.path;
    const fileUrl = `/uploads/${req.file.filename}`;
    
    // Determine media type
    let mediaType = 'unknown';
    if (req.file.mimetype.startsWith('image/')) {
      mediaType = 'image';
    } else if (req.file.mimetype.startsWith('audio/')) {
      mediaType = 'audio';
    } else if (req.file.mimetype.startsWith('video/')) {
      mediaType = 'video';
    }
    
    // Upload the media first (may not save to DB if not connected)
    try {
      media = await mediaController.uploadMedia(userId, mediaType, fileUrl);
    } catch (mediaError) {
      console.warn('Media upload to DB failed (continuing anyway):', mediaError.message);
      // Create a temporary media object if DB upload fails
      media = {
        _id: 'temp_' + Date.now(),
        user: userId,
        type: mediaType,
        url: fileUrl,
        analysisResult: null
      };
    }
    
    // Get model type from request body (default to fast_balanced for video)
    const modelType = req.body.modelType || 'fast_balanced';
    
    // Then analyze it
    let analysisResult;
    try {
      if (mediaType === 'image') {
        // Check if hybrid video model is selected for image analysis
        if (modelType === 'hybrid') {
          // Use video model to analyze the image (it will extract frames from the image)
          analysisResult = await runVideoInference(filePath, 'hybrid');
        } else {
          // Use standard image model
          analysisResult = await runImageInference(filePath);
        }
      } else if (mediaType === 'audio') {
        analysisResult = await runAudioInference(filePath);
      } else if (mediaType === 'video') {
        // Validate model type for video
        if (modelType !== 'fast_balanced' && modelType !== 'hybrid') {
          throw new Error('Invalid model type. Must be "fast_balanced" or "hybrid"');
        }
        analysisResult = await runVideoInference(filePath, modelType);
      } else {
        throw new Error('Unsupported media type');
      }
      
      // Update the media record with analysis results (only if it's a real DB document)
      if (media && media._id && !media._id.toString().startsWith('temp_') && mongoose.connection.readyState === 1) {
        try {
          media.analysisResult = analysisResult;
          await media.save();
        } catch (saveError) {
          console.warn('Failed to save analysis result to DB:', saveError.message);
          // Continue anyway - analysis result is still returned
        }
      }
      
      // Check if response was already sent
      if (!res.headersSent) {
        res.json({
          media,
          analysis: analysisResult
        });
      }
    } catch (analysisError) {
      console.error('Analysis error:', analysisError);
      // Still return media upload success even if analysis fails
      if (!res.headersSent) {
        res.status(200).json({
          media: media || { type: mediaType, url: fileUrl },
          analysis: {
            error: analysisError.message,
            prediction: 'ERROR',
            isDeepFake: false,
            confidence: 0.0
          }
        });
      }
    }
  } catch (err) {
    console.error('Upload and analyze error:', err);
    if (!res.headersSent) {
      res.status(400).json({ error: err.message || 'Unknown error occurred' });
    }
  }
});

// Grad-CAM endpoint for image and video visualization
app.post('/api/media/gradcam', upload.single('file'), async (req, res) => {
  let media = null;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    console.log('Grad-CAM request:', {
      filename: req.file.filename,
      mimetype: req.file.mimetype
    });
    
    const filePath = req.file.path;
    const targetClass = req.body.targetClass ? parseInt(req.body.targetClass) : null;
    const modelType = req.body.modelType || 'fast_balanced';
    const targetFrameIdx = req.body.targetFrameIdx ? parseInt(req.body.targetFrameIdx) : null;
    
    // Generate Grad-CAM based on file type
    let gradcamResult;
    if (req.file.mimetype.startsWith('image/')) {
      // Image Grad-CAM
      gradcamResult = await runImageGradCAM(filePath, targetClass);
    } else if (req.file.mimetype.startsWith('video/')) {
      // Video Grad-CAM
      if (modelType !== 'fast_balanced' && modelType !== 'hybrid') {
        return res.status(400).json({ error: 'Invalid model type. Must be "fast_balanced" or "hybrid"' });
      }
      gradcamResult = await runVideoGradCAM(filePath, modelType, targetFrameIdx);
    } else {
      return res.status(400).json({ error: 'Grad-CAM is only available for images and videos' });
    }
    
    if (!res.headersSent) {
      res.json({
        success: true,
        gradcamUrl: gradcamResult.gradcamUrl,
        prediction: gradcamResult.prediction,
        confidence: gradcamResult.confidence
      });
    }
  } catch (err) {
    console.error('Grad-CAM error:', err);
    if (!res.headersSent) {
      res.status(400).json({ error: err.message || 'Failed to generate Grad-CAM visualization' });
    }
  }
});

// Support routes
app.post('/api/support', async (req, res) => {
  try {
    console.log('Submit support request:', req.body);
    const { userId, message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    const support = await supportController.submitSupportRequest(userId, message);
    res.status(201).json(support);
  } catch (err) {
    console.error('Submit support request error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/support', async (req, res) => {
  try {
    console.log('Get support requests request');
    const requests = await supportController.getSupportRequests();
    res.json(requests);
  } catch (err) {
    console.error('Get support requests error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/support/:id', async (req, res) => {
  try {
    console.log('Get support request by ID:', req.params.id);
    const request = await supportController.getSupportRequestById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Support request not found' });
    res.json(request);
  } catch (err) {
    console.error('Get support request by ID error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/support/:id', async (req, res) => {
  try {
    console.log('Update support request:', req.params.id, req.body);
    const request = await supportController.updateSupportRequest(req.params.id, req.body);
    res.json(request);
  } catch (err) {
    console.error('Update support request error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/support/:id', async (req, res) => {
  try {
    console.log('Delete support request:', req.params.id);
    const result = await supportController.deleteSupportRequest(req.params.id);
    res.json(result);
  } catch (err) {
    console.error('Delete support request error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/support/stats', async (req, res) => {
  try {
    console.log('Get support stats request');
    const stats = await supportController.getSupportStats();
    res.json(stats);
  } catch (err) {
    console.error('Get support stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

// User routes
app.get('/api/users', async (req, res) => {
  try {
    console.log('Get all users request');
    const users = await userController.getAllUsers();
    res.json(users);
  } catch (err) {
    console.error('Get all users error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/user/:id', async (req, res) => {
  try {
    console.log('Get user profile request:', req.params.id);
    const user = await userController.getProfile(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('Get user profile error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/user/:id/stats', async (req, res) => {
  try {
    console.log('Get user stats request:', req.params.id);
    const stats = await userController.getUserStats(req.params.id);
    res.json(stats);
  } catch (err) {
    console.error('Get user stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/user/:id', async (req, res) => {
  try {
    console.log('Update user profile request:', req.params.id, req.body);
    const user = await userController.updateProfile(req.params.id, req.body);
    res.json(user);
  } catch (err) {
    console.error('Update user profile error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/user/:id', async (req, res) => {
  try {
    console.log('Delete user request:', req.params.id);
    const result = await userController.deleteUser(req.params.id);
    res.json(result);
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(400).json({ error: err.message });
  }
});

// Chat API endpoint with Gemini AI
app.post('/api/chat', async (req, res) => {
  try {
    const { message, safeMode } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Gemini API configuration
    const GEMINI_API_KEY = 'AIzaSyCNypsMKSNYe36JxU-jFFxNf2lh98O8ENM';

    // System prompt to make the AI act as DeepGuard AI
    const systemPrompt = `You are DeepGuard AI, an expert assistant specialized in deepfake detection and AI forensics. 
Your role is to help users understand:
- Deepfake detection techniques and methods
- How to use the AiForensics platform
- Upload processes and file requirements
- Analysis results and confidence scores
- Security and privacy features
- General AI forensics questions

Be helpful, professional, and concise. Focus on deepfake detection, media analysis, and platform guidance.
${safeMode ? 'Always maintain safe and appropriate responses. Avoid harmful or inappropriate content.' : ''}

User's question: ${message}`;

    // Try multiple models and API versions
    const modelsToTry = [
      { model: 'gemini-1.5-pro', version: 'v1beta' },
      { model: 'gemini-1.5-flash', version: 'v1beta' },
      { model: 'gemini-pro', version: 'v1beta' },
      { model: 'gemini-1.5-pro', version: 'v1' },
      { model: 'gemini-1.5-flash', version: 'v1' },
      { model: 'gemini-pro', version: 'v1' }
    ];

    let response;
    let lastError;
    let successfulModel = null;

    for (const { model, version } of modelsToTry) {
      try {
        const apiUrl = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
        console.log(`Trying model: ${model} with API version: ${version}`);
        
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: systemPrompt
              }]
            }],
            generationConfig: {
              temperature: 0.7,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 1024,
            },
            safetySettings: safeMode ? [
              {
                category: 'HARM_CATEGORY_HARASSMENT',
                threshold: 'BLOCK_MEDIUM_AND_ABOVE'
              },
              {
                category: 'HARM_CATEGORY_HATE_SPEECH',
                threshold: 'BLOCK_MEDIUM_AND_ABOVE'
              },
              {
                category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                threshold: 'BLOCK_MEDIUM_AND_ABOVE'
              },
              {
                category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
                threshold: 'BLOCK_MEDIUM_AND_ABOVE'
              }
            ] : []
          })
        });

        if (response.ok) {
          successfulModel = { model, version };
          console.log(`Successfully connected to ${model} using ${version}`);
          break;
        } else {
          const errorText = await response.text();
          lastError = { model, version, error: errorText };
          console.log(`Model ${model} (${version}) failed:`, errorText.substring(0, 100));
        }
      } catch (err) {
        lastError = { model, version, error: err.message };
        console.log(`Model ${model} (${version}) error:`, err.message);
        continue;
      }
    }

    if (!response || !response.ok) {
      const errorText = lastError?.error || 'Unknown error';
      let errorMessage = 'Failed to connect to AI service';
      try {
        const parsedError = JSON.parse(errorText);
        errorMessage = parsedError.error?.message || parsedError.error || errorMessage;
      } catch (e) {
        errorMessage = `All models failed. Last attempt: ${lastError?.model} (${lastError?.version}). Please check your API key.`;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    
    // Extract the reply from Gemini response
    let reply = 'I apologize, but I encountered an issue processing your request. Please try again.';
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      reply = data.candidates[0].content.parts[0].text;
    } else if (data.error) {
      console.error('Gemini API error response:', data.error);
      reply = `I apologize, but I encountered an error: ${data.error.message || 'Unknown error'}. Please try again later.`;
    } else if (data.promptFeedback && data.promptFeedback.blockReason) {
      console.error('Gemini API blocked:', data.promptFeedback);
      reply = 'I cannot respond to that request due to safety restrictions. Please try rephrasing your question.';
    }

    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ 
      error: err.message || 'Chat service temporarily unavailable',
      reply: err.message || 'I apologize, but I encountered an error connecting to my knowledge base. Please try again.'
    });
  }
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB (optional - server will work without it)
const startServer = async () => {
  try {
    // Try to connect to MongoDB, but don't block server startup
    try {
      await connectDB();
      console.log('✅ MongoDB connected');
    } catch (dbError) {
      console.warn('⚠️ MongoDB connection failed, but server will continue without database');
      console.warn('   Inference services will still work, but media won\'t be saved to database');
    }
    
    // Start server regardless of DB connection
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📡 API endpoints available at http://localhost:${PORT}/api`);
      if (mongoose.connection.readyState === 1) {
        console.log('✅ Database: Connected');
      } else {
        console.log('⚠️ Database: Not connected (optional)');
      }
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
  }
};

// Handle unhandled promise rejections to prevent crashes
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit the process, just log the error
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit the process, just log the error
});

startServer();
