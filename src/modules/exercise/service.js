import Exercise from './model.js';
import { AppError } from '../../utils/app-error.js';
import { endOfDay, formatDateKey, startOfDay } from '../../utils/date.js';
import { buildDateFilter, getPagination } from '../../utils/query.js';

const serializeExercise = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;

  return {
    id: String(source._id),
    exerciseName: source.exerciseName,
    exerciseType: source.exerciseType,
    duration: source.duration,
    date: new Date(source.date).toISOString(),
    notes: source.notes || '',
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

export const createExercise = async (userId, input) => {
  const record = await Exercise.create({ ...input, user: userId });
  return serializeExercise(record);
};

export const getExerciseHistory = async (userId, query = {}) => {
  const { page, limit, skip } = getPagination(query);
  const dateRange = buildDateFilter(query);
  const filter = { user: userId };

  if (dateRange) {
    filter.date = dateRange;
  }

  const [records, total] = await Promise.all([
    Exercise.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Exercise.countDocuments(filter),
  ]);

  return {
    records: records.map(serializeExercise),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getTodayExercise = async (userId) => {
  const today = new Date();
  const records = await Exercise.find({
    user: userId,
    date: { $gte: startOfDay(today), $lte: endOfDay(today) },
  }).sort({ createdAt: -1 });

  return {
    date: formatDateKey(today),
    totalDuration: records.reduce((sum, record) => sum + record.duration, 0),
    count: records.length,
    records: records.map(serializeExercise),
  };
};

export const updateExercise = async (userId, recordId, updates) => {
  const record = await Exercise.findOneAndUpdate(
    { _id: recordId, user: userId },
    updates,
    { returnDocument: 'after', runValidators: true }
  );

  if (!record) {
    throw new AppError('Exercise record not found.', 404);
  }

  return serializeExercise(record);
};

export const deleteExercise = async (userId, recordId) => {
  const record = await Exercise.findOneAndDelete({ _id: recordId, user: userId });

  if (!record) {
    throw new AppError('Exercise record not found.', 404);
  }

  return { id: String(record._id) };
};

export { serializeExercise };
