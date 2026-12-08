function statusBadge(total, percent) {
  if (total === 0) return 'Ready to start';
  if (percent === 100) return 'All done!';
  if (percent >= 70) return 'Great work!';
  if (percent >= 35) return 'Good pace';
  return 'Keep going!';
}

function progressMessage(total, percent) {
  if (total === 0) return 'Add tasks or habits to start tracking your week.';
  if (percent === 100) return 'Amazing! You completed everything this week.';
  if (percent >= 50) return "You're making great progress this week.";
  return 'Every completed item moves you forward.';
}

export default function ProgressBar({ summary }) {
  if (!summary) return null;
  const weekly = summary.weekly || {
    completed: summary.completed,
    total: summary.total,
    percent: summary.percent,
  };

  return (
    <section className="progress" aria-label="Weekly progress">
      <div className="progress-head">
        <h2>Weekly Progress</h2>
        <span className="progress-badge">{statusBadge(weekly.total, weekly.percent)}</span>
      </div>
      <div className="progress-top">
        <strong>
          {weekly.completed} / {weekly.total}
        </strong>
        <span className="muted small">{weekly.percent}% completed</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={weekly.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Weekly progress"
      >
        <div className="progress-fill" style={{ width: `${weekly.percent}%` }} />
      </div>
      <p className="progress-sub">
        {progressMessage(weekly.total, weekly.percent)} &middot; Today: {summary.completed} of {summary.total} done
      </p>
    </section>
  );
}
