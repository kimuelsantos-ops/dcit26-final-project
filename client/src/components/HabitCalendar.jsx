import { useMemo, useState } from 'react';
import { todayString } from '../utils/date.js';

function addDaysKey(key, delta) {
  const d = new Date(`${key}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Interactive Weekly/Monthly habit calendar showing completed, partial, missed, upcoming, and rest days. */
export default function HabitCalendar({ habit, checkIns = [], onSelectDate }) {
  const [view, setView] = useState('month');
  const [selectedKey, setSelectedKey] = useState(todayString());
  const todayKey = todayString();

  const checkInMap = useMemo(() => {
    const map = new Map();
    for (const ci of checkIns) {
      map.set(new Date(ci.checkInDate).toISOString().slice(0, 10), ci);
    }
    return map;
  }, [checkIns]);

  const startKey = habit.startDate
    ? new Date(habit.startDate).toISOString().slice(0, 10)
    : habit.createdAt
      ? new Date(habit.createdAt).toISOString().slice(0, 10)
      : todayKey;

  const days = useMemo(() => {
    const list = [];
    const totalDays = view === 'week' ? 7 : 30;
    const startOffset = view === 'week' ? -5 : -25;
    for (let i = 0; i < totalDays; i += 1) {
      const key = addDaysKey(todayKey, startOffset + i);
      const d = new Date(`${key}T00:00:00.000Z`);
      const dow = d.getUTCDay();
      const scheduled =
        key >= startKey &&
        (Array.isArray(habit.scheduledDays) ? habit.scheduledDays.includes(dow) : true);
      const ci = checkInMap.get(key);

      let status = 'unscheduled';
      if (scheduled) {
        if (ci?.isCompleted) status = 'completed';
        else if (ci && ci.actualValue > 0) status = 'partial';
        else if (key > todayKey) status = 'upcoming';
        else if (key === todayKey) status = 'upcoming';
        else status = 'missed';
      } else if (ci?.isCompleted) {
        status = 'completed';
      }

      list.push({
        key,
        dayNum: d.getUTCDate(),
        weekday: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][dow],
        status,
        checkIn: ci || null,
        scheduled,
      });
    }
    return list;
  }, [view, todayKey, startKey, habit.scheduledDays, checkInMap]);

  const selectedDay = days.find((d) => d.key === selectedKey) || days[days.length - 1];

  return (
    <section className="habit-calendar-section" aria-label="Habit calendar">
      <div className="section-head">
        <div>
          <h2>Habit Calendar</h2>
          <p className="muted small">Tap any day to inspect recorded progress.</p>
        </div>
        <div className="badge-tabs">
          <button
            type="button"
            className={`badge-tab ${view === 'week' ? 'active' : ''}`}
            onClick={() => setView('week')}
          >
            Weekly
          </button>
          <button
            type="button"
            className={`badge-tab ${view === 'month' ? 'active' : ''}`}
            onClick={() => setView('month')}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="calendar-legend">
        <span><i className="cal-dot completed" /> Completed</span>
        <span><i className="cal-dot partial" /> Partial</span>
        <span><i className="cal-dot missed" /> Missed</span>
        <span><i className="cal-dot upcoming" /> Upcoming</span>
        <span><i className="cal-dot unscheduled" /> Rest day</span>
      </div>

      <div className={`habit-calendar-grid ${view === 'week' ? 'is-week' : ''}`}>
        {days.map((d) => (
          <button
            key={d.key}
            type="button"
            className={`cal-cell status-${d.status} ${selectedKey === d.key ? 'is-selected' : ''}`}
            onClick={() => {
              setSelectedKey(d.key);
              onSelectDate?.(d);
            }}
            title={`${d.key}: ${d.status}`}
          >
            <span className="cal-wd">{d.weekday}</span>
            <strong className="cal-num">{d.dayNum}</strong>
          </button>
        ))}
      </div>

      {selectedDay && (
        <div className="cal-detail-box">
          <strong>{selectedDay.key}</strong>
          <span className="muted small">
            {selectedDay.checkIn
              ? `${selectedDay.checkIn.actualValue} / ${habit.targetValue} ${habit.targetUnit} (${Math.round(selectedDay.checkIn.completionPercentage)}%)`
              : selectedDay.scheduled
                ? selectedDay.key > todayKey
                  ? 'Scheduled upcoming day'
                  : selectedDay.key === todayKey
                    ? 'Scheduled today — not completed yet'
                    : 'Scheduled day — missed'
                : 'Unscheduled rest day'}
          </span>
        </div>
      )}
    </section>
  );
}
