import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  type: { type: String, enum: ['audio', 'image', 'video'], required: true },
  url: { type: String, required: true },
  analysisResult: { type: Object },
  uploadedAt: { type: Date, default: Date.now }
});

const Media = mongoose.model('Media', mediaSchema);
export default Media;