import mongoose from 'mongoose';

const powercutSchema = new mongoose.Schema({
  message: {
    type: String,
    required: true,
  },
  startTime: {
    type: Date,
    default: Date.now,
  },
  endTime: {
    type: Date,
    default: null,
  },
  notifiedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
}, { timestamps: true });

const PowerCut = mongoose.model('PowerCut', powercutSchema);

export default PowerCut;