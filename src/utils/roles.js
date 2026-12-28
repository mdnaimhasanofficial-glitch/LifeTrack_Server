export const ROLES = Object.freeze({
  ADMIN: 'admin',
  TRAINER: 'trainer',
  USER: 'user',
});

export const ROLE_VALUES = Object.values(ROLES);

/**
 * Legacy accounts created before roles existed are treated as regular users.
 */
export const normalizeRole = (value) => {
  const role = typeof value === 'string' ? value : value?.role;
  return ROLE_VALUES.includes(role) ? role : ROLES.USER;
};

/**
 * Accounts without an explicit isActive flag are considered active.
 */
export const isAccountActive = (user) => user?.isActive !== false;

/**
 * Mongo filter that matches regular users, including legacy documents that do
 * not have a role field yet.
 */
export const USER_ROLE_FILTER = Object.freeze({
  $or: [{ role: ROLES.USER }, { role: { $exists: false } }],
});

export const userRoleFilter = () => ({
  $or: [{ role: ROLES.USER }, { role: { $exists: false } }],
});
