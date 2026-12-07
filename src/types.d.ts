import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type Icon = ComponentProps<typeof Ionicons>['name'];

export interface Habit {
  id: string;
  name: string;
  icon: Icon;
  color: string;
  frequency: 'everyday' | 'specific';
  selectedDays: number[];
  completedDates: string[];
  bestStreak: number;
  goldRewardDate?: string | null;
  deadlineTime?: string | null;
}

export interface Player {
  hp: number;
  maxHp: number;
  xp: number;
  level: number;
  gold: number;
  name: string;
  avatarId: string;
  ownedAvatars: string[];
}

export interface Avatar {
  id: string;
  name: string;
  icon: Icon;
  color: string;
  price: number;
}

export interface Theme {
  bg: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  gold: string;
  danger: string;
  accent?: string;
  onAccent?: string;
}
