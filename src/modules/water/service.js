import Water from './model.js';
import { AppError } from '../../utils/app-error.js';
import { endOfDay, formatDateKey, startOfDay } from '../../utils/date.js';
import { buildDateFilter, getPagination } from '../../utils/query.js';

const serializeWater = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;

  return {
    id: String(source._id),
    amount: source.amount,
    date: new Date(source.date).toISOString(),
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

export const buildWaterSummary = (records, waterGoal, dateKey) => {
  const serializedRecords = records.map(serializeWater);
  const total = records.reduce((sum, record) => sum + record.amount, 0);
  const goal = waterGoal || 2000;
  const percentage = Math.min(100, Math.round((total / goal) * 100));

  return {
    date: dateKey,
    total,
    goal,
    percentage,
    remaining: Math.max(0, goal - total),
    count: serializedRecords.length,
    records: serializedRecords,
  };
};

export const createWater = async (userId, input) => {
  const record = await Water.create({ ...input, user: userId });
  return serializeWater(record);
};

export const getTodayWater = async (userId, waterGoal) => {
  const today = new Date();
  const records = await Water.find({
    user: userId,
    date: { $gte: startOfDay(today), $lte: endOfDay(today) },
  }).sort({ createdAt: -1 });

  return buildWaterSummary(records, waterGoal, formatDateKey(today));
};

export const getWaterHistory = async (userId, query = {}) => {
  const { page, limit, skip } = getPagination(query);
  const dateRange = buildDateFilter(query);
  const filter = { user: userId };

  if (dateRange) {
    filter.date = dateRange;
  }

  const [records, total] = await Promise.all([
    Water.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Water.countDocuments(filter),
  ]);

  return {
    records: records.map(serializeWater),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const updateWater = async (userId, recordId, updates) => {
  const record = await Water.findOneAndUpdate(
    { _id: recordId, user: userId },
    updates,
    { returnDocument: 'after', runValidators: true }
  );

  if (!record) {
    throw new AppError('Water record not found.', 404);
  }

  return serializeWater(record);
};

export const deleteWater = async (userId, recordId) => {
  const record = await Water.findOneAndDelete({ _id: recordId, user: userId });

  if (!record) {
    throw new AppError('Water record not found.', 404);
  }

  return { id: String(record._id) };
};

export { serializeWater };
