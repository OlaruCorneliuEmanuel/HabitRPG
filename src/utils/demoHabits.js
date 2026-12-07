import { getDateStr } from './constants';

/** @returns {import('../types').Habit[]} */
export function createDemoHabits() {
  return [
    {
      id: 'breakfast',
      name: 'Breakfast',
      icon: 'cafe',
      color: '#FFD36B',
      frequency: 'everyday',
      selectedDays: [0, 1, 2, 3, 4, 5, 6],
      deadlineTime: '08:30',
      completedDates: [],
      bestStreak: 0,
    },
    {
      id: '1',
      name: '30m Coding / React Native',
      icon: 'code-slash',
      color: '#4ECDC4',
      frequency: 'everyday',
      selectedDays: [0, 1, 2, 3, 4, 5, 6],
      completedDates: [
        getDateStr(new Date(Date.now() - 86400000 * 10)),
        getDateStr(new Date(Date.now() - 86400000 * 9)),
        getDateStr(new Date(Date.now() - 86400000 * 6)),
        getDateStr(new Date(Date.now() - 86400000 * 5)),
        getDateStr(new Date(Date.now() - 86400000 * 3)),
        getDateStr(new Date(Date.now() - 86400000 * 2)),
        getDateStr(new Date(Date.now() - 86400000 * 1)),
      ],
      bestStreak: 4
    },
    {
      id: '2',
      name: 'Antrenament Forță',
      icon: 'barbell',
      color: '#FF6B6B',
      frequency: 'specific',
      selectedDays: [1, 3, 5],
      completedDates: [
        getDateStr(new Date(Date.now() - 86400000 * 9)),
        getDateStr(new Date(Date.now() - 86400000 * 7)),
        getDateStr(new Date(Date.now() - 86400000 * 4)),
        getDateStr(new Date(Date.now() - 86400000 * 2)),
      ],
      bestStreak: 5
    },
    {
      id: '3',
      name: '2L Hidratare',
      icon: 'water',
      color: '#45B7D1',
      frequency: 'everyday',
      selectedDays: [0, 1, 2, 3, 4, 5, 6],
      completedDates: [
        getDateStr(new Date(Date.now() - 86400000 * 5)),
        getDateStr(new Date(Date.now() - 86400000 * 2)),
        getDateStr(new Date(Date.now() - 86400000 * 1)),
      ],
      bestStreak: 3
    }
  ];
}
