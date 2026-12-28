import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long.'],
      maxlength: [60, 'Name must be at most 60 characters long.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters long.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['admin', 'trainer', 'user'],
        message: 'Role must be one of: admin, trainer, user.',
      },
      default: 'user',
      index: true,
    },
    profileImage: {
      type: String,
      default: '',
      trim: true,
    },
    waterGoal: {
      type: Number,
      default: 2000,
      min: [500, 'Daily water goal must be at least 500 ml.'],
      max: [6000, 'Daily water goal must be at most 6,000 ml.'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1, createdAt: -1 });

const User = mongoose.model('User', userSchema);

export default User;
