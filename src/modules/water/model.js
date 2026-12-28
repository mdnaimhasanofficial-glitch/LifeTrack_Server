import mongoose from 'mongoose';

const waterSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Water amount is required.'],
      min: [1, 'Water amount must be greater than 0 ml.'],
      max: [5000, 'Water amount cannot be more than 5,000 ml in one entry.'],
    },
    date: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { timestamps: true }
);

waterSchema.index({ user: 1, date: -1, createdAt: -1 });

const Water = mongoose.model('Water', waterSchema);

export default Water;
