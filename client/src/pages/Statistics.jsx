import { useEffect, useState } from 'react';
import { getStatistics } from '../api/client.js';
import { todayString } from '../utils/date.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

function ComparisonCard({ title, periodLabel, comparison }) {
  const { current, previous, delta, percentChange } = comparison;
  const trendClass = delta > 0 ? 'trend-up' : delta < 0 ? 'trend-down' : 'trend-flat';
  const deltaText = delta > 0 ? `+${delta}` : `${delta}`;
  const pctText = percentChange > 0 ? `+${percentChange}%` : `${percentChange}%`;

  return (
    <article className="comparison-card">
      <div className="comparison-head">
        <h3>{title}</h3>
        <span className={`trend-pill ${trendClass}`}>{pctText}</span>
      </div>
      <div className="comparison-values">
        <div>
          <strong className="comparison-main">{current}</strong>
          <span className="muted small">Current {periodLabel}</span>
        </div>
        <div>
          <strong className="comparison-prev">{previous}</strong>
          <span className="muted small">Previous {periodLabel}</span>
        </div>
        <div>
          <strong className={`comparison-delta ${trendClass}`}>{deltaText}</strong>
          <span className="muted small">Net change</span>
        </div>
      </div>
    </article>
  );
}

/** Personal Growth Statistics + Separate Task Analytics and Habit Analytics. */
export default function Statistics() {
  const today = todayString();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getStatistics({ date: today, tzOffset: String(new Date().getTimezoneOffset()) }, controller.signal)
      .then(setStats)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [today, reloadKey]);

  if (loading) return <Loading text="Loading your growth statistics..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!stats) return null;

  const maxWeekdayCount = Math.max(1, ...stats.byWeekday.map((d) => d.count));
  const ta = stats.taskAnalytics;
  const ha = stats.habitAnalytics;

  return (
    <section className="stats-page">
      <header>
        <p className="muted small date-eyebrow">PERSONAL GROWTH STATISTICS</p>
        <h1>Your Progress &amp; Analytics</h1>
        <p className="muted">Separate insights for task accomplishments and habit consistency.</p>
      </header>

      <div className="growth-kpi-grid">
        <article className="growth-kpi-card tone-indigo">
          <span className="growth-kpi-label">Completed This Week</span>
          <strong className="growth-kpi-value">{stats.tasksCompletedThisWeek}</strong>
          <span className="muted small">
            {stats.tasksDoneThisWeek} tasks &middot; {stats.habitsDoneThisWeek} habit check-ins
          </span>
        </article>

        <article className="growth-kpi-card tone-emerald">
          <span className="growth-kpi-label">Habits Maintained</span>
          <strong className="growth-kpi-value">
            {stats.habitsMaintained} / {stats.totalHabits}
          </strong>
          <span className="muted small">Checked in this week</span>
        </article>

        <article className="growth-kpi-card tone-pink">
          <span className="growth-kpi-label">Task Completion Rate</span>
          <strong className="growth-kpi-value">{stats.completionRate}%</strong>
          <span className="muted small">Goal completion percentage</span>
        </article>

        <article className="growth-kpi-card tone-amber">
          <span className="growth-kpi-label">Most Productive Day</span>
          <strong className="growth-kpi-value">
            {stats.mostProductiveDay ? stats.mostProductiveDay.fullDay : 'No data yet'}
          </strong>
          <span className="muted small">
            {stats.mostProductiveDay
              ? `${stats.mostProductiveDay.count} total completions`
              : 'Complete items to reveal your best day'}
          </span>
        </article>
      </div>

      <section className="settings-card" aria-label="Productivity by day of week">
        <div className="section-head">
          <div>
            <h2>Productivity by Day of Week</h2>
            <p className="muted small">Total completed tasks and habit check-ins per weekday.</p>
          </div>
        </div>
        <div className="weekday-chart">
          {stats.byWeekday.map((entry) => {
            const heightPct = Math.round((entry.count / maxWeekdayCount) * 100);
            const isBest = stats.mostProductiveDay?.fullDay === entry.fullDay && entry.count > 0;
            return (
              <div key={entry.day} className="weekday-col">
                <span className="weekday-count">{entry.count}</span>
                <div className="weekday-bar-track">
                  <div
                    className={`weekday-bar-fill ${isBest ? 'is-best' : ''}`}
                    style={{ height: `${Math.max(entry.count > 0 ? 10 : 0, heightPct)}%` }}
                  />
                </div>
                <span className={`weekday-label ${isBest ? 'is-best' : ''}`}>{entry.day}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="comparison-grid" aria-label="Weekly and monthly comparisons">
        <ComparisonCard title="Weekly Comparison" periodLabel="7 days" comparison={stats.weeklyComparison} />
        <ComparisonCard title="Monthly Comparison" periodLabel="30 days" comparison={stats.monthlyComparison} />
      </section>

      {/* Separate Task Analytics & Habit Analytics */}
      <section className="comparison-grid" aria-label="Task and Habit Analytics">
        {ta && (
          <article className="settings-card">
            <div className="section-head">
              <h2>Task Analytics</h2>
            </div>
            <dl className="analytics-list">
              <div><dt>Total Completed</dt><dd>{ta.completedTasks} / {ta.totalTasks} ({ta.completionRate}%)</dd></div>
              <div><dt>Completed This Week / Month</dt><dd>{ta.completedThisWeek} / {ta.completedThisMonth}</dd></div>
              <div><dt>Most Used Category</dt><dd>{ta.mostUsedCategory ? `${ta.mostUsedCategory.name} (${ta.mostUsedCategory.count})` : '—'}</dd></div>
              <div><dt>Average Actual Time</dt><dd>{ta.averageActualMinutes ? `${ta.averageActualMinutes} min` : '—'}</dd></div>
              <div><dt>Estimated vs. Actual Difficulty</dt><dd>{ta.difficultyAccuracy.matched} matched · {ta.difficultyAccuracy.harder} harder · {ta.difficultyAccuracy.easier} easier</dd></div>
              <div><dt>Priority Distribution</dt><dd>Urgent {ta.priorityDistribution.urgent} · High {ta.priorityDistribution.high} · Med {ta.priorityDistribution.medium} · Low {ta.priorityDistribution.low}</dd></div>
              <div><dt>Overdue Tasks</dt><dd>{ta.overdueCount}</dd></div>
            </dl>
          </article>
        )}

        {ha && (
          <article className="settings-card">
            <div className="section-head">
              <h2>Habit Analytics</h2>
            </div>
            <dl className="analytics-list">
              <div><dt>Total Successful Check-Ins</dt><dd>{ha.totalCheckIns}</dd></div>
              <div><dt>Daily / Weekly / Monthly Rates</dt><dd>{ha.dailyCompletionRate}% / {ha.weeklyCompletionRate}% / {ha.monthlyCompletionRate}%</dd></div>
              <div><dt>Current Best Streak</dt><dd>{ha.currentStreak} days</dd></div>
              <div><dt>Longest Streak</dt><dd>{ha.longestStreak} days</dd></div>
              <div><dt>Most Consistent Habit</dt><dd>{ha.mostConsistentHabit ? `${ha.mostConsistentHabit.title} (${ha.mostConsistentHabit.rate}%)` : '—'}</dd></div>
              <div><dt>Needs Attention</dt><dd>{ha.leastConsistentHabit ? `${ha.leastConsistentHabit.title} (${ha.leastConsistentHabit.rate}%)` : '—'}</dd></div>
            </dl>
          </article>
        )}
      </section>
    </section>
  );
}
