const crypto = require('crypto');

const db = require('../config/db');
const { EntityFactory } = require('../patterns/entityFactory');
const userRepository = require('../repositories/userRepository');
const { AppError } = require('../utils/errors');
const { signToken } = require('../utils/authToken');

const verificationStore = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = String(storedHash).split(':');
  if (!salt || !originalHash) {
    return storedHash === password;
  }

  const nextHash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(nextHash, 'hex'));
}

function createCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function normalizeDepartments(payload) {
  if (payload.role === 'teacher') {
    const rawDepartments = Array.isArray(payload.departments)
      ? payload.departments
      : payload.department
        ? [payload.department]
        : [];
    return [...new Set(rawDepartments.map((item) => String(item).trim()).filter(Boolean))];
  }

  return payload.department ? [String(payload.department).trim()] : [];
}

async function signup(payload) {
  const existingUser = await userRepository.findByEmail(payload.email);
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const userId = crypto.randomUUID();
  const verificationCode = createCode();

  await db.transaction(async (connection) => {
    await userRepository.create(connection, {
      id: userId,
      ...payload,
      department: normalizeDepartments(payload).join(','),
      year: payload.role === 'student' ? payload.year : null,
      section: payload.role === 'student' ? payload.section : null,
      passwordHash: hashPassword(payload.password),
    });
  });

  verificationStore.set(userId, verificationCode);

  return {
    requiresVerification: true,
    userId,
    verificationCode,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  };
}

async function verifyAccount({ userId, code }) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError('Pending account not found', 404);
  }

  if (String(verificationStore.get(userId)) !== String(code)) {
    throw new AppError('Invalid verification code', 400);
  }

  await db.transaction(async (connection) => {
    await userRepository.markVerified(connection, userId);
  });

  verificationStore.delete(userId);
  const verifiedUser = await userRepository.findById(userId);

  return {
    token: signToken(userId),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    user: EntityFactory.user(verifiedUser),
  };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email);

  if (!user || !verifyPassword(password, user.password)) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isVerified) {
    throw new AppError('Please verify your email before logging in', 403);
  }

  return {
    token: signToken(user.id),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    user: EntityFactory.user(user),
  };
}

async function logout() {
  return;
}

async function updateProfile(currentUser, payload) {
  const departments = normalizeDepartments({ ...payload, role: currentUser.role });

  await db.transaction(async (connection) => {
    await userRepository.updateProfile(connection, {
      id: currentUser.id,
      name: payload.name,
      university: payload.university,
      department: departments.join(','),
      year: currentUser.role === 'student' ? payload.year : null,
      section: currentUser.role === 'student' ? payload.section : null,
    });
  });

  const updatedUser = await userRepository.findById(currentUser.id);
  return EntityFactory.user(updatedUser);
}

module.exports = { signup, verifyAccount, login, logout, updateProfile };
