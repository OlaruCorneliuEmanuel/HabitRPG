import { getDateStr } from './constants';
import { isHabitDueOnDate } from './streakHelper';

export const REMINDER_MINUTES = 30;
const REMINDER_DAYS = 30;
const MAX_PENDING_REMINDERS = 60;

/** @param {string} value */
export function parseDueTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

/** @param {number} minutes */
export function formatTime(minutes) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
  return hour + ':' + String(minutes % 60).padStart(2, '0');
}

/** @param {import('../types').Habit[]} habits @param {Date} [now] */
export function getReminderOccurrences(habits, now = new Date()) {
  const reminders = [];

  for (const habit of habits) {
    const minutes = parseDueTime(habit.deadlineTime ?? '');
    if (minutes == null) continue;
    const completedDates = new Set(habit.completedDates);
    for (let offset = 0; offset < REMINDER_DAYS; offset++) {
      const due = new Date(now);
      due.setDate(due.getDate() + offset);
      if (!isHabitDueOnDate(habit, due) || completedDates.has(getDateStr(due))) continue;
      due.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);

      const date = due.getTime() - REMINDER_MINUTES * 60_000;
      if (date <= now.getTime()) continue;
      reminders.push({
        date,
        key: JSON.stringify([habit.id, habit.name, habit.deadlineTime, date]),
        title: habit.name,
        body: 'Due by ' + formatTime(minutes),
      });
    }
  }

  return reminders.sort((a, b) => a.date - b.date).slice(0, MAX_PENDING_REMINDERS);
}
