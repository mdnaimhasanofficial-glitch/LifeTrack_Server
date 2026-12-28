import mongoose from 'mongoose';

const workoutExerciseSchema = new mongoose.Schema(
  {
    exerciseName: {
      type: String,
      required: [true, 'Exercise name is required.'],
      trim: true,
      minlength: [2, 'Exercise name must be at least 2 characters long.'],
      maxlength: [80, 'Exercise name must be at most 80 characters long.'],
    },
    sets: {
      type: Number,
      required: [true, 'Sets are required.'],
      min: [1, 'Sets must be at least 1.'],
      max: [50, 'Sets cannot be more than 50.'],
    },
    repetitions: {
      type: Number,
      required: [true, 'Repetitions are required.'],
      min: [1, 'Repetitions must be at least 1.'],
      max: [500, 'Repetitions cannot be more than 500.'],
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Exercise notes must be at most 200 characters long.'],
    },
  },
  { _id: false }
);

const workoutPlanSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Workout plan title is required.'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long.'],
      maxlength: [100, 'Title must be at most 100 characters long.'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Description must be at most 1,000 characters long.'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    creatorRole: {
      type: String,
      enum: {
        values: ['admin', 'trainer'],
        message: 'Creator role must be admin or trainer.',
      },
      required: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assigned user is required.'],
      index: true,
    },
    exercises: {
      type: [workoutExerciseSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0 && value.length <= 50,
        message: 'A workout plan must include between 1 and 50 exercises.',
      },
      required: true,
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required.'],
      min: [1, 'Duration must be at least 1 minute.'],
      max: [1440, 'Duration cannot be more than 1,440 minutes.'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'completed'],
        message: 'Status must be either active or completed.',
      },
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

workoutPlanSchema.index({ user: 1, status: 1, updatedAt: -1 });
workoutPlanSchema.index({ createdBy: 1, status: 1, updatedAt: -1 });

const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);

export default WorkoutPlan;
