import mongoose from 'mongoose';

const trainerAssignmentSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: 'Status must be either active or inactive.',
      },
      default: 'active',
      index: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { timestamps: true }
);

// A user can have at most one active trainer at a time. Inactive history rows
// are exempt, so reassignment keeps the full assignment history.
trainerAssignmentSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
    name: 'one_active_trainer_per_user',
  }
);
trainerAssignmentSchema.index({ trainer: 1, status: 1, assignedAt: -1 });
trainerAssignmentSchema.index({ user: 1, assignedAt: -1 });

const TrainerAssignment = mongoose.model('TrainerAssignment', trainerAssignmentSchema);

export default TrainerAssignment;
