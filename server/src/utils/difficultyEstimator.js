const { DIFFICULTIES } = require('../models/Task');

const HARD_KEYWORDS = [
  'exam', 'examination', 'project', 'resume', 'presentation', 'coding', 'course',
  'artwork', 'deep clean', 'budget', 'research', 'thesis', 'workout', 'run',
];
const LIGHT_KEYWORDS = [
  'water', 'bed', 'walk', 'stretch', 'note', 'notes', 'files', 'fruit', 'outdoors', 'meal',
];

function scoreToDifficulty(score) {
  if (score <= 1.4) return 'very-easy';
  if (score <= 2.3) return 'easy';
  if (score <= 3.3) return 'moderate';
  if (score <= 4.2) return 'hard';
  return 'very-hard';
}

/**
 * Estimates initial difficulty from item attributes, user experience level, and past completion feedback.
 * Treated as an initial recommendation the user can adjust before saving.
 */
function estimateDifficulty({
  kind = 'task',
  title = '',
  description = '',
  estimatedDuration = 0,
  subtasksCount = 0,
  trackingType = 'yes-no',
  targetValue = 1,
  targetUnit = '',
  scheduledDaysCount = 7,
  experienceLevel = 'intermediate',
  historyBias = 0,
}) {
  const text = `${title} ${description}`.toLowerCase();
  const factors = [];
  let score = 2.6; // starts near moderate

  if (HARD_KEYWORDS.some((kw) => text.includes(kw))) {
    score += 0.85;
    factors.push('Activity complexity keywords suggest higher focus');
  } else if (LIGHT_KEYWORDS.some((kw) => text.includes(kw))) {
    score -= 0.85;
    factors.push('Activity looks lightweight and routine-friendly');
  }

  if (kind === 'task') {
    const mins = Number(estimatedDuration) || 0;
    if (mins > 0) {
      if (mins <= 15) {
        score -= 0.8;
        factors.push('Short estimated duration (≤15 min)');
      } else if (mins <= 30) {
        score -= 0.3;
        factors.push('Quick session (15–30 min)');
      } else if (mins >= 120) {
        score += 1.0;
        factors.push('Long duration (2+ hours)');
      } else if (mins >= 60) {
        score += 0.5;
        factors.push('Extended session (1+ hour)');
      }
    }

    const count = Number(subtasksCount) || 0;
    if (count >= 5) {
      score += 0.85;
      factors.push(`Multi-step task (${count} subtasks)`);
    } else if (count >= 3) {
      score += 0.45;
      factors.push(`Several subtasks (${count} steps)`);
    }
  } else {
    if (trackingType === 'measurable') {
      score += 0.35;
      const unit = String(targetUnit || '').toLowerCase();
      const target = Number(targetValue) || 1;
      if ((unit.includes('min') && target >= 45) || (unit.includes('page') && target >= 20)) {
        score += 0.65;
        factors.push(`Ambitious measurable target (${target} ${targetUnit})`);
      } else {
        factors.push(`Measurable daily target (${target} ${targetUnit || 'units'})`);
      }
    }
    if (scheduledDaysCount >= 6) {
      score += 0.35;
      factors.push('High weekly consistency requirement');
    } else if (scheduledDaysCount <= 3) {
      score -= 0.25;
      factors.push('Manageable weekly schedule');
    }
  }

  if (experienceLevel === 'beginner') {
    score += 0.45;
    factors.push('Adjusted for Beginner experience level');
  } else if (experienceLevel === 'advanced') {
    score -= 0.4;
    factors.push('Adjusted for Advanced experience level');
  }

  if (historyBias !== 0) {
    score += Math.max(-0.6, Math.min(0.6, historyBias));
    factors.push('Calibrated from your past completion ratings');
  }

  const clamped = Math.max(1, Math.min(5, score));
  const difficulty = scoreToDifficulty(clamped);
  return {
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'moderate',
    factors: factors.slice(0, 4),
    note: 'Initial recommendation based on your inputs and history — feel free to adjust it.',
  };
}

module.exports = { estimateDifficulty };
