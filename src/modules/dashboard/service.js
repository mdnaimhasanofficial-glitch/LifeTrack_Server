import Water from '../water/model.js';
import Exercise from '../exercise/model.js';
import Sleep from '../sleep/model.js';
import WorkoutPlan from '../workout-plan/model.js';
import TrainerAssignment from '../trainer-assignment/model.js';
import { serializeSleep } from '../sleep/service.js';
import { getAdminOverview } from '../admin/service.js';
import { getTrainerDashboard } from '../trainer/service.js';
import {
  addDays,
  endOfDay,
  formatDateKey,
  formatDuration,
  getWeekDays,
  startOfDay,
  startOfWeek,
} from '../../utils/date.js';
import { isAccountActive, normalizeRole, ROLES } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';

const getWaterTitle = (value) => {
  const hour = new Date(value).getHours();

  if (hour < 12) return 'Morning Hydration';
  if (hour < 17) return 'Afternoon Hydration';
  if (hour < 21) return 'Evening Hydration';
  return 'Night Hydration';
};

const serializeRecent = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;
  return source;
};

const buildRecentItems = (waterRecords, exerciseRecords, sleepRecords) => {
  const items = [];

  waterRecords.forEach((raw) => {
    const record = serializeRecent(raw);
    items.push({
      id: String(record._id),
      type: 'water',
      category: 'Water',
      title: getWaterTitle(record.createdAt),
      date: new Date(record.date).toISOString(),
      createdAt: record.createdAt,
      amountLabel: `${record.amount.toLocaleString('en-US')} ml`,
      sortDate: new Date(record.date).getTime(),
      sortCreatedAt: new Date(record.createdAt).getTime(),
    });
  });

  exerciseRecords.forEach((raw) => {
    const record = serializeRecent(raw);
    items.push({
      id: String(record._id),
      type: 'exercise',
      category: 'Exercise',
      title: record.exerciseName,
      date: new Date(record.date).toISOString(),
      createdAt: record.createdAt,
      amountLabel: `${record.duration} min`,
      sortDate: new Date(record.date).getTime(),
      sortCreatedAt: new Date(record.createdAt).getTime(),
    });
  });

  sleepRecords.forEach((raw) => {
    const record = serializeRecent(raw);
    items.push({
      id: String(record._id),
      type: 'sleep',
      category: 'Sleep',
      title: 'Night sleep',
      date: new Date(record.date).toISOString(),
      createdAt: record.createdAt,
      amountLabel: formatDuration(record.duration),
      sortDate: new Date(record.date).getTime(),
      sortCreatedAt: new Date(record.createdAt).getTime(),
    });
  });

  return items
    .sort((first, second) => {
      return second.sortDate - first.sortDate || second.sortCreatedAt - first.sortCreatedAt;
    })
    .slice(0, 5)
    .map(({ sortDate, sortCreatedAt, ...item }) => item);
};

export const getDashboardData = async (user) => {
  const userId = user._id;
  const role = normalizeRole(user);

  if (role === ROLES.ADMIN) {
    const overview = await getAdminOverview();
    return { role: ROLES.ADMIN, ...overview };
  }

  if (role === ROLES.TRAINER) {
    const trainerDashboard = await getTrainerDashboard(user);
    return { role: ROLES.TRAINER, ...trainerDashboard };
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const todayKey = formatDateKey(now);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfDay(addDays(weekStart, 6));
  const weekDays = getWeekDays(now);

  const [
    waterGroups,
    exerciseFacets,
    sleepGroups,
    latestSleepRaw,
    recentWater,
    recentExercise,
    recentSleep,
    activeAssignment,
    activePlansRaw,
    activePlanCount,
  ] = await Promise.all([
      Water.aggregate([
        { $match: { user: userId, date: { $gte: weekStart, $lte: weekEnd } } },
        {
          $group: {
            _id: '$date',
            total: { $sum: '$amount' },
            entries: { $sum: 1 },
          },
        },
      ]),
      Exercise.aggregate([
        { $match: { user: userId, date: { $gte: weekStart, $lte: weekEnd } } },
        {
          $facet: {
            weekly: [
              {
                $group: {
                  _id: '$date',
                  minutes: { $sum: '$duration' },
                  sessions: { $sum: 1 },
                },
              },
            ],
            todayWorkouts: [
              { $match: { date: { $gte: todayStart, $lte: todayEnd } } },
              { $sort: { createdAt: -1 } },
              {
                $project: {
                  _id: 1,
                  exerciseName: 1,
                  exerciseType: 1,
                  duration: 1,
                },
              },
            ],
          },
        },
      ]),
      Sleep.aggregate([
        { $match: { user: userId, date: { $gte: weekStart, $lte: weekEnd } } },
        {
          $group: {
            _id: '$date',
            minutes: { $sum: '$duration' },
            entries: { $sum: 1 },
          },
        },
      ]),
      Sleep.findOne({ user: userId }).sort({ sleepTime: -1, createdAt: -1 }).lean(),
      Water.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(5).lean(),
      Exercise.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(5).lean(),
      Sleep.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(5).lean(),
      TrainerAssignment.findOne({ user: userId, status: 'active' }).populate(
        'trainer',
        'name email profileImage role isActive'
      ),
      WorkoutPlan.find({ user: userId, status: 'active' })
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(3)
        .populate('createdBy', 'name email profileImage role isActive'),
      WorkoutPlan.countDocuments({ user: userId, status: 'active' }),
    ]);

  const waterByDate = new Map(waterGroups.map((group) => [formatDateKey(group._id), group]));
  const exerciseByDate = new Map(
    (exerciseFacets[0]?.weekly || []).map((group) => [formatDateKey(group._id), group])
  );
  const sleepByDate = new Map(sleepGroups.map((group) => [formatDateKey(group._id), group]));

  const waterDays = weekDays.map((day) => ({
    date: day.dateKey,
    label: day.label,
    amount: waterByDate.get(day.dateKey)?.total || 0,
  }));

  const exerciseDays = weekDays.map((day) => ({
    date: day.dateKey,
    label: day.label,
    minutes: exerciseByDate.get(day.dateKey)?.minutes || 0,
  }));

  const sleepDays = weekDays.map((day) => ({
    date: day.dateKey,
    label: day.label,
    minutes: sleepByDate.get(day.dateKey)?.minutes || 0,
  }));

  const waterGoal = user.waterGoal || 2000;
  const todayWaterTotal = waterByDate.get(todayKey)?.total || 0;
  const todayWaterEntries = waterByDate.get(todayKey)?.entries || 0;
  const todayExercise = exerciseByDate.get(todayKey);
  const todaySleepEntries = sleepByDate.get(todayKey)?.entries || 0;

  const weeklyWaterTotal = waterDays.reduce((sum, day) => sum + day.amount, 0);
  const weeklyExerciseTotal = exerciseDays.reduce((sum, day) => sum + day.minutes, 0);
  const weeklyExerciseSessions = (exerciseFacets[0]?.weekly || []).reduce(
    (sum, group) => sum + group.sessions,
    0
  );
  const weeklySleepTotal = sleepDays.reduce((sum, day) => sum + day.minutes, 0);
  const weeklySleepNights = sleepDays.filter((day) => day.minutes > 0).length;

  const todayWorkouts = (exerciseFacets[0]?.todayWorkouts || []).map((workout) => ({
    id: String(workout._id),
    exerciseName: workout.exerciseName,
    exerciseType: workout.exerciseType,
    duration: workout.duration,
  }));

  const assignedTrainer =
    activeAssignment?.trainer &&
    normalizeRole(activeAssignment.trainer) === ROLES.TRAINER &&
    isAccountActive(activeAssignment.trainer)
      ? {
          ...toMiniUser(activeAssignment.trainer),
          assignedAt: activeAssignment.assignedAt,
        }
      : null;

  const activeWorkoutPlans = {
    count: activePlanCount,
    plans: activePlansRaw.map((plan) => ({
      id: String(plan._id),
      title: plan.title,
      duration: plan.duration,
      status: plan.status,
      updatedAt: plan.updatedAt,
      createdBy: toMiniUser(plan.createdBy),
    })),
  };

  return {
    role: ROLES.USER,
    today: {
      water: {
        total: todayWaterTotal,
        goal: waterGoal,
        percentage: Math.min(100, Math.round((todayWaterTotal / waterGoal) * 100)),
        remaining: Math.max(0, waterGoal - todayWaterTotal),
      },
      exercise: {
        duration: todayExercise?.minutes || 0,
        sessions: todayExercise?.sessions || 0,
        workouts: todayWorkouts,
      },
      sleep: latestSleepRaw ? serializeSleep(latestSleepRaw) : null,
      activities: {
        count: todayWaterEntries + (todayExercise?.sessions || 0) + todaySleepEntries,
        waterEntries: todayWaterEntries,
        exerciseSessions: todayExercise?.sessions || 0,
        sleepLogs: todaySleepEntries,
      },
    },
    weekly: {
      water: {
        total: weeklyWaterTotal,
        days: waterDays,
      },
      exercise: {
        total: weeklyExerciseTotal,
        sessions: weeklyExerciseSessions,
        averagePerDay: Math.round(weeklyExerciseTotal / 7),
        days: exerciseDays,
      },
      sleep: {
        total: weeklySleepTotal,
        nightsLogged: weeklySleepNights,
        average: weeklySleepNights > 0 ? Math.round(weeklySleepTotal / weeklySleepNights) : 0,
        days: sleepDays,
      },
    },
    recent: buildRecentItems(recentWater, recentExercise, recentSleep),
    assignedTrainer,
    activeWorkoutPlans,
  };
};
