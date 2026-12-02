import mongoose from 'mongoose';

const blockedDateSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    reason: {
      type: String,
      trim: true,
      default: 'Studio Closed',
    },
  },
  { timestamps: true }
);

export default mongoose.model('BlockedDate', blockedDateSchema);