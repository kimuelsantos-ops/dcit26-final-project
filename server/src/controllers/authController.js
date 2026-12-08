const { randomBytes } = require('crypto');
const Session = require('../models/Session');
const User = require('../models/User');
const Category = require('../models/Category');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const HabitCheckIn = require('../models/HabitCheckIn');
const XpTransaction = require('../models/XpTransaction');
const { ensureDefaultCategories } = require('../data/onboardingDefaults');
const {
  clearSessionCookie,
  createSession,
  hashPassword,
  hashToken,
  publicUser,
  readSessionToken,
  verifyPassword,
} = require('../utils/auth');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      return res.status(400).json({ message: 'Name must be between 2 and 60 characters' });
    }
    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Password must be between 8 and 128 characters' });
    }

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      hasCompletedOnboarding: false,
    });
    await ensureDefaultCategories(user._id);
    await createSession(user, res);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect' });
    }

    await createSession(user, res);
    res.status(200).json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.getCurrentUser = (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};

const USERNAME_PATTERN = /^[a-z0-9._-]{2,30}$/;
const AVATAR_DATA_PATTERN = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/;

exports.updateCurrentUser = async (req, res, next) => {
  try {
    const { name, username, email, bio, avatarUrl, interests, experienceLevel, timezone } = req.body || {};
    const setFields = {};
    const unsetFields = {};
    let hasChanges = false;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
        return res.status(400).json({ message: 'Name must be between 2 and 60 characters' });
      }
      setFields.name = name.trim();
      hasChanges = true;
    }

    if (username !== undefined) {
      const normalizedUsername = typeof username === 'string' ? username.trim().replace(/^@+/, '').toLowerCase() : '';
      if (!normalizedUsername) {
        unsetFields.username = 1;
      } else {
        if (!USERNAME_PATTERN.test(normalizedUsername)) {
          return res.status(400).json({
            message: 'Username must be 2–30 characters using letters, numbers, dots, underscores, or hyphens',
          });
        }
        setFields.username = normalizedUsername;
      }
      hasChanges = true;
    }

    if (email !== undefined) {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Enter a valid email address' });
      }
      setFields.email = normalizedEmail;
      hasChanges = true;
    }

    if (bio !== undefined) {
      if (typeof bio !== 'string' || bio.trim().length > 200) {
        return res.status(400).json({ message: 'Short bio must be at most 200 characters' });
      }
      setFields.bio = bio.trim();
      hasChanges = true;
    }

    if (avatarUrl !== undefined) {
      const trimmedAvatar = typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
      if (trimmedAvatar) {
        const isHttpUrl = /^https?:\/\/\S+$/i.test(trimmedAvatar) && trimmedAvatar.length <= 1000;
        const isDataImage = AVATAR_DATA_PATTERN.test(trimmedAvatar) && trimmedAvatar.length <= 350000;
        if (!isHttpUrl && !isDataImage) {
          return res.status(400).json({ message: 'Please provide a valid image file or http(s) image URL' });
        }
      }
      setFields.avatarUrl = trimmedAvatar;
      hasChanges = true;
    }

    if (interests !== undefined) {
      if (!Array.isArray(interests) || interests.length > 15) {
        return res.status(400).json({ message: 'Please choose up to 15 personal growth interests' });
      }
      const cleaned = [];
      const seen = new Set();
      for (const raw of interests) {
        const item = typeof raw === 'string' ? raw.trim() : '';
        if (item.length < 2 || item.length > 40) {
          return res.status(400).json({ message: 'Each interest must be between 2 and 40 characters' });
        }
        const key = item.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          cleaned.push(item);
        }
      }
      setFields.interests = cleaned;
      hasChanges = true;
    }

    if (experienceLevel !== undefined) {
      if (!['beginner', 'intermediate', 'advanced'].includes(experienceLevel)) {
        return res.status(400).json({ message: 'Invalid experience level' });
      }
      setFields.experienceLevel = experienceLevel;
      hasChanges = true;
    }

    if (timezone !== undefined) {
      if (typeof timezone !== 'string' || !timezone.trim() || timezone.length > 80) {
        return res.status(400).json({ message: 'Invalid timezone' });
      }
      setFields.timezone = timezone.trim();
      hasChanges = true;
    }

    if (!hasChanges) {
      return res.status(400).json({ message: 'Provide at least one profile field to update' });
    }

    const updateDoc = {};
    if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
    if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;

    const user = await User.findByIdAndUpdate(req.user._id, updateDoc, {
      new: true,
      runValidators: true,
    });
    res.status(200).json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ message: 'Current password is required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ message: 'New password must be between 8 and 128 characters' });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.passwordHash = await hashPassword(newPassword);
    await user.save();
    res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    const response = {
      message: 'If an account with that email exists, a reset code has been generated.',
    };

    if (user) {
      const token = randomBytes(3).toString('hex').toUpperCase();
      user.resetTokenHash = hashToken(token);
      user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
      if (process.env.NODE_ENV !== 'production') {
        response.resetCode = token;
      }
    }

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (!trimmedCode) {
      return res.status(400).json({ message: 'Reset code is required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ message: 'New password must be between 8 and 128 characters' });
    }

    const user = await User.findOne({
      email: normalizedEmail,
      resetTokenHash: hashToken(trimmedCode),
      resetTokenExpiresAt: { $gt: new Date() },
    }).select('+resetTokenHash +resetTokenExpiresAt');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.passwordHash = await hashPassword(newPassword);
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    await user.save();

    res.status(200).json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const token = readSessionToken(req);
    if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
    clearSessionCookie(res);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({
      user: req.user._id,
      expiresAt: { $gt: new Date() },
    })
      .sort({ expiresAt: -1 })
      .lean();
    const currentId = String(req.session._id);
    res.status(200).json(
      sessions.map((s) => ({
        id: String(s._id),
        expiresAt: s.expiresAt,
        current: String(s._id) === currentId,
      }))
    );
  } catch (err) {
    next(err);
  }
};

exports.revokeOtherSessions = async (req, res, next) => {
  try {
    const result = await Session.deleteMany({
      user: req.user._id,
      _id: { $ne: req.session._id },
    });
    res.status(200).json({ revokedCount: result.deletedCount || 0 });
  } catch (err) {
    next(err);
  }
};

exports.exportMyData = async (req, res, next) => {
  try {
    const [categories, tasks, habits, checkIns, xpHistory] = await Promise.all([
      Category.find({ owner: req.user._id }).lean(),
      Task.find({ owner: req.user._id, type: { $ne: 'habit' } }).lean(),
      Habit.find({ owner: req.user._id }).lean(),
      HabitCheckIn.find({ owner: req.user._id }).lean(),
      XpTransaction.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean(),
    ]);
    res.status(200).json({
      exportedAt: new Date().toISOString(),
      user: publicUser(req.user),
      categories,
      tasks,
      habits,
      checkIns,
      xpHistory,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Promise.all([
      HabitCheckIn.deleteMany({ owner: userId }),
      Habit.deleteMany({ owner: userId }),
      Task.deleteMany({ owner: userId }),
      Category.deleteMany({ owner: userId }),
      XpTransaction.deleteMany({ owner: userId }),
      Session.deleteMany({ user: userId }),
      User.deleteOne({ _id: userId }),
    ]);
    clearSessionCookie(res);
    res.status(200).json({ message: 'Account deleted' });
  } catch (err) {
    next(err);
  }
};
