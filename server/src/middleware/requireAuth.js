const Session = require('../models/Session');
const { hashToken, readSessionToken } = require('../utils/auth');

module.exports = async function requireAuth(req, res, next) {
  try {
    const token = readSessionToken(req);
    if (!token) return res.status(401).json({ message: 'Please log in to continue' });

    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    }).populate('user');
    if (!session || !session.user) {
      return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    }

    req.user = session.user;
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
};
