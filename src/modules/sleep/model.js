import mongoose from 'mongoose';

const sleepSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sleepTime: {
      type: Date,
      required: [true, 'Bedtime is required.'],
    },
    wakeTime: {
      type: Date,
      required: [true, 'Wake-up time is required.'],
    },
    duration: {
      type: Number,
      required: true,
      min: [1, 'Sleep duration must be at least 1 minute.'],
      max: [1440, 'Sleep duration cannot be more than 24 hours.'],
    },
    date: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Notes must be at most 300 characters long.'],
    },
  },
  { timestamps: true }
);

sleepSchema.index({ user: 1, date: -1, sleepTime: -1 });

const Sleep = mongoose.model('Sleep', sleepSchema);

export default Sleep;
