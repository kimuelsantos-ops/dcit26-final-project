const MILESTONES = [
  { target: 5, title: 'First Steps' },
  { target: 10, title: 'Productivity Pro' },
  { target: 25, title: 'Consistency Master' },
  { target: 50, title: 'Habit Hero' },
  { target: 100, title: 'Taskify Legend' },
];

/** Displays the user's progress toward the next completion milestone. */
export default function AchievementCard({ tasksCompleted = 0 }) {
  const next = MILESTONES.find((m) => tasksCompleted < m.target);

  return (
    <section className="achievement-card" aria-label="Next achievement">
      <h2 className="achievement-heading">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
        Your next achievement
      </h2>
      {next ? (
        <>
          <p className="achievement-copy">
            Complete {next.target - tasksCompleted} more {next.target - tasksCompleted === 1 ? 'task' : 'tasks'} to
            unlock &ldquo;{next.title}&rdquo;!
          </p>
          <p className="muted small">
            {tasksCompleted} / {next.target} tasks completed
          </p>
        </>
      ) : (
        <>
          <p className="achievement-copy">You&apos;ve unlocked &ldquo;Taskify Legend&rdquo;!</p>
          <p className="muted small">{tasksCompleted} tasks completed &middot; All milestones unlocked</p>
        </>
      )}
    </section>
  );
}
