import mongoose from 'mongoose';

export const EXERCISE_TYPES = [
  'Cardio',
  'Strength',
  'Flexibility',
  'Walking',
  'Running',
  'Cycling',
  'Gym',
  'Yoga',
  'Other',
];

const exerciseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    exerciseName: {
      type: String,
      required: [true, 'Exercise name is required.'],
      trim: true,
      minlength: [2, 'Exercise name must be at least 2 characters long.'],
      maxlength: [80, 'Exercise name must be at most 80 characters long.'],
    },
    exerciseType: {
      type: String,
      required: [true, 'Exercise type is required.'],
      enum: {
        values: EXERCISE_TYPES,
        message: `Exercise type must be one of: ${EXERCISE_TYPES.join(', ')}.`,
      },
    },
    duration: {
      type: Number,
      required: [true, 'Exercise duration is required.'],
      min: [1, 'Exercise duration must be at least 1 minute.'],
      max: [1440, 'Exercise duration cannot be more than 1,440 minutes.'],
    },
    date: {
      type: Date,
      default: Date.now,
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

exerciseSchema.index({ user: 1, date: -1, createdAt: -1 });

const Exercise = mongoose.model('Exercise', exerciseSchema);

export default Exercise;
