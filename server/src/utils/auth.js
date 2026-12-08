const { promisify } = require('util');
const { createHash, randomBytes, scrypt: scryptCallback, timingSafeEqual } = require('crypto');
const Session = require('../models/Session');

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'taskify_session';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || '').split(':');
  if (!salt || !key || !/^[a-f0-9]{128}$/i.test(key)) return false;
  const derivedKey = await scrypt(password, salt, 64);
  return timingSafeEqual(derivedKey, Buffer.from(key, 'hex'));
}

function readSessionToken(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : '';
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION_MS / 1000}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

async function createSession(user, res) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await Session.create({ user: user._id, tokenHash: hashToken(token), expiresAt });
  setSessionCookie(res, token);
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    username: user.username || '',
    email: user.email,
    bio: user.bio || '',
    avatarUrl: user.avatarUrl || '',
    interests: Array.isArray(user.interests) ? user.interests : [],
    experienceLevel: user.experienceLevel || 'intermediate',
    totalXp: user.totalXp || 0,
    currentLevel: user.currentLevel || 1,
    timezone: user.timezone || 'UTC',
    createdAt: user.createdAt,
    hasCompletedOnboarding: user.hasCompletedOnboarding !== false,
  };
}

module.exports = {
  SESSION_COOKIE,
  createSession,
  clearSessionCookie,
  hashPassword,
  hashToken,
  publicUser,
  readSessionToken,
  verifyPassword,
};
