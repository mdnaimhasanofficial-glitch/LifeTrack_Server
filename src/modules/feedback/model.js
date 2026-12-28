import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer is required.'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required.'],
      index: true,
    },
    workoutPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutPlan',
      default: null,
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Feedback message is required.'],
      trim: true,
      minlength: [1, 'Feedback message cannot be empty.'],
      maxlength: [1000, 'Feedback message must be at most 1,000 characters long.'],
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ trainer: 1, createdAt: -1 });
feedbackSchema.index({ user: 1, createdAt: -1 });
feedbackSchema.index({ workoutPlan: 1, createdAt: -1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;
