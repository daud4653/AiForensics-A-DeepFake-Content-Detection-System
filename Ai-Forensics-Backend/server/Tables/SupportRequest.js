import mongoose from 'mongoose';

const supportRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['open', 'closed'], default: 'open' }
});

const SupportRequest = mongoose.model('SupportRequest', supportRequestSchema);
export default SupportRequest;