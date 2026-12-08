function StatIcon({ kind }) {
  const props = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  switch (kind) {
    case 'completed':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'streak':
      return (
        <svg {...props}>
          <path d="M12 3c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-2.5-1.5-4.5-3-6.5-.5 1.5-1.5 2-2.5 2C12.5 5 12 4 12 3Z" />
          <path d="M8.5 14.5A4.5 4.5 0 0 0 12 21a4.5 4.5 0 0 0 3.5-7.3" />
        </svg>
      );
    case 'rate':
      return (
        <svg {...props}>
          <path d="M3 17 9 11l4 4 8-8" />
          <path d="M17 7h4v4" />
        </svg>
      );
    case 'xp':
      return (
        <svg {...props}>
          <polygon points="12 3 14.8 8.7 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.7 12 3" />
        </svg>
      );
    default:
      return null;
  }
}

/** 2x2 KPI stat grid for completed tasks, streak, completion rate, and XP. */
export default function DashboardStats({ summary }) {
  if (!summary) return null;

  const cards = [
    { kind: 'completed', value: summary.tasksCompleted ?? 0, label: 'Tasks completed' },
    { kind: 'streak', value: summary.dayStreak ?? 0, label: 'Day streak' },
    { kind: 'rate', value: `${summary.completionRate ?? summary.percent ?? 0}%`, label: 'Completion rate' },
    { kind: 'xp', value: summary.experiencePoints ?? 0, label: 'Experience points' },
  ];

  return (
    <section className="stats-grid" aria-label="Activity summary">
      {cards.map((card) => (
        <article key={card.kind} className={`stat-card stat-${card.kind}`}>
          <span className="stat-icon">
            <StatIcon kind={card.kind} />
          </span>
          <strong className="stat-value">{card.value}</strong>
          <span className="stat-label">{card.label}</span>
        </article>
      ))}
    </section>
  );
}
