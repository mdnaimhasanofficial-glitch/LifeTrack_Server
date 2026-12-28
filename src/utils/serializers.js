import { isAccountActive, normalizeRole } from './roles.js';

/**
 * Serialize a populated or lean user reference into a small safe shape.
 * Password hashes are never included.
 */
export const toMiniUser = (value) => {
  if (!value) {
    return null;
  }

  const source = typeof value.toObject === 'function' ? value.toObject() : value;
  const id = source._id ?? source.id;

  if (!id) {
    return null;
  }

  return {
    id: String(id),
    name: source.name || '',
    email: source.email || '',
    profileImage: source.profileImage || '',
    role: normalizeRole(source),
    isActive: isAccountActive(source),
  };
};
