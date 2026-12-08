const mongoose = require('mongoose');

function idIsValid(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id)) && mongoose.isValidObjectId(id);
}

function pickAllowed(body, fields) {
  const data = {};
  if (!body || typeof body !== 'object') return data;
  for (const key of fields) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  return data;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { idIsValid, pickAllowed, escapeRegex };
