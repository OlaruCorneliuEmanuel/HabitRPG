export const REMINDER_OPTIONS = [null, 0, 15, 30, 60];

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

/** @param {import('../types').Habit} habit */
export function getReminderTimes(habit) {
  if (habit.dueTime == null || habit.reminderMinutes == null) return [];

  const offsetTime = habit.dueTime - habit.reminderMinutes;
  const hour = Math.floor(((offsetTime + 1440) % 1440) / 60);
  const minute = (offsetTime + 1440) % 60;
  if (habit.frequency === 'everyday') return [{ hour, minute, weekday: null }];

  const dayOffset = offsetTime < 0 ? 6 : 0;
  return [...new Set(habit.selectedDays)].map(day => ({
    hour,
    minute,
    weekday: (day + dayOffset) % 7 + 1,
  }));
}
