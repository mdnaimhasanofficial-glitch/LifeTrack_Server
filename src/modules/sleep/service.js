import Sleep from './model.js';
import { AppError } from '../../utils/app-error.js';
import {
  addDays,
  endOfDay,
  formatDateKey,
  getWeekDays,
  startOfWeek,
} from '../../utils/date.js';
import { buildDateFilter, getPagination } from '../../utils/query.js';
import { validateSleepRange } from './validation.js';

const serializeSleep = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;

  return {
    id: String(source._id),
    sleepTime: new Date(source.sleepTime).toISOString(),
    wakeTime: new Date(source.wakeTime).toISOString(),
    duration: source.duration,
    date: new Date(source.date).toISOString(),
    notes: source.notes || '',
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

export const createSleep = async (userId, input) => {
  const record = await Sleep.create({ ...input, user: userId });
  return serializeSleep(record);
};

export const getLatestSleep = async (userId) => {
  const record = await Sleep.findOne({ user: userId }).sort({
    sleepTime: -1,
    createdAt: -1,
  });

  return record ? serializeSleep(record) : null;
};

export const getWeeklySleepSummary = async (userId, referenceDate = new Date()) => {
  const weekStart = startOfWeek(referenceDate);
  const weekEnd = endOfDay(addDays(weekStart, 6));
  const weekDays = getWeekDays(referenceDate);

  const grouped = await Sleep.aggregate([
    { $match: { user: userId, date: { $gte: weekStart, $lte: weekEnd } } },
    {
      $group: {
        _id: '$date',
        minutes: { $sum: '$duration' },
        entries: { $sum: 1 },
      },
    },
  ]);

  const sleepByDate = new Map(
    grouped.map((item) => [formatDateKey(item._id), item.minutes])
  );

  const days = weekDays.map((day) => ({
    date: day.dateKey,
    label: day.label,
    minutes: sleepByDate.get(day.dateKey) || 0,
  }));

  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  const nightsLogged = days.filter((day) => day.minutes > 0).length;

  return {
    average: nightsLogged > 0 ? Math.round(total / nightsLogged) : 0,
    total,
    nightsLogged,
    days,
  };
};

export const getSleepHistory = async (userId, query = {}) => {
  const { page, limit, skip } = getPagination(query);
  const dateRange = buildDateFilter(query);
  const filter = { user: userId };

  if (dateRange) {
    filter.date = dateRange;
  }

  const [records, total, weekly] = await Promise.all([
    Sleep.find(filter).sort({ date: -1, sleepTime: -1 }).skip(skip).limit(limit),
    Sleep.countDocuments(filter),
    getWeeklySleepSummary(userId),
  ]);

  return {
    records: records.map(serializeSleep),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    weekly,
  };
};

export const updateSleep = async (userId, recordId, updates) => {
  const record = await Sleep.findOne({ _id: recordId, user: userId });

  if (!record) {
    throw new AppError('Sleep record not found.', 404);
  }

  const finalSleepTime = updates.sleepTime ?? record.sleepTime;
  const finalWakeTime = updates.wakeTime ?? record.wakeTime;
  const timing = validateSleepRange(finalSleepTime, finalWakeTime);

  record.sleepTime = timing.sleepTime;
  record.wakeTime = timing.wakeTime;
  record.duration = timing.duration;
  record.date = timing.date;

  if (updates.notes !== undefined) {
    record.notes = updates.notes;
  }

  await record.save();
  return serializeSleep(record);
};

export const deleteSleep = async (userId, recordId) => {
  const record = await Sleep.findOneAndDelete({ _id: recordId, user: userId });

  if (!record) {
    throw new AppError('Sleep record not found.', 404);
  }

  return { id: String(record._id) };
};

export { serializeSleep };
