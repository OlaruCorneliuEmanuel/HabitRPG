import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView,
  TextInput, Modal, StatusBar, Alert, AppState, Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

import { STORAGE_KEY, WEEKDAYS, COLORS, ICONS, getDateStr } from './src/utils/constants';
import { calculateStreaks, calculateYesterdayDamage, isHabitDueOnDate } from './src/utils/streakHelper';
import RPGHeader from './src/components/RPGHeader';
import CalendarHeatmap from './src/components/CalendarHeatmap';
import { AvatarShop, CharacterPanel } from './src/components/CharacterPanels';
import { DEFAULT_PLAYER, GOLD_PER_HABIT, applyHabitReward, buyAvatar, equipAvatar } from './src/utils/character';
import { createDemoHabits } from './src/utils/demoHabits';
import { getAvatarTheme } from './src/utils/avatarTheme';
import HabitTimingFields, { HabitTimingBadge } from './src/components/HabitTimingFields';
import { formatTime, parseDueTime } from './src/utils/habitTiming';
import { reconcileReminders, requestNotificationAccess, supportsLocalNotifications } from './src/utils/localNotifications';

/** @typedef {import('./src/types').Habit} Habit */
/** @typedef {import('./src/types').Player} Player */

/** @type {{ player: Player, habits: Habit[], darkMode: boolean }} */
const INITIAL_DATA = { player: DEFAULT_PLAYER, habits: [], darkMode: true };
const STARTING_PLAYER = { ...DEFAULT_PLAYER, level: 12, xp: 80, gold: 50 };
let saveQueue = Promise.resolve();

const TABS = /** @type {const} */ ([
  { name: 'Today', icon: 'today' },
  { name: 'Habits', icon: 'list' },
  { name: 'Stats', icon: 'stats-chart' },
  { name: 'Shop', icon: 'storefront' },
  { name: 'Character', icon: 'person' },
]);

export default function App() {
  const { demo } = useLocalSearchParams();
  const demoMode = demo === '1';
  return <HabitRPG key={demoMode ? 'demo' : 'regular'} demoMode={demoMode} />;
}

/** @param {{ demoMode: boolean }} props */
function HabitRPG({ demoMode }) {
  const { tab } = useLocalSearchParams();
  const activeTab = TABS.find(item => item.name.toLowerCase() === tab)?.name ?? 'Today';
  const storageKey = demoMode ? STORAGE_KEY + '_demo' : STORAGE_KEY;
  const [data, setData] = useState(INITIAL_DATA);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const { player, habits, darkMode } = data;

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedHabit, setSelectedHabit] = useState(/** @type {Habit | null} */ (null));

  const [editingId, setEditingId] = useState(/** @type {string | null} */ (null));
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(/** @type {Habit['icon']} */ (ICONS[0]));
  const [color, setColor] = useState(COLORS[0]);
  const [frequency, setFrequency] = useState(/** @type {Habit['frequency']} */ ('everyday'));
  const [selectedDays, setSelectedDays] = useState([1, 3, 5]);
  const [deadlineTime, setDeadlineTime] = useState('');
  const [deadlineError, setDeadlineError] = useState('');
  const [reminderAttempt, setReminderAttempt] = useState(0);
  const [reminderStatus, setReminderStatus] = useState(/** @type {'ready' | 'permission' | 'web' | 'error'} */ ('ready'));

  const todayStr = getDateStr();
  const todayDayIndex = new Date().getDay();

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        await saveQueue;
        const saved = await AsyncStorage.getItem(storageKey);
        const parsed = saved ? JSON.parse(saved) : null;
        if (active) {
          setData({
            player: parsed ? { ...DEFAULT_PLAYER, ...parsed.player } : STARTING_PLAYER,
            habits: parsed?.habits ?? (saved ? [] : createDemoHabits()),
            darkMode: parsed?.darkMode ?? true,
          });
          setLoaded(true);
        }
      } catch (error) {
        console.error(error);
        if (active) setLoadError(true);
      }
    }

    loadData();
    return () => { active = false; };
  }, [loadAttempt, storageKey]);

  useEffect(() => {
    if (!loaded) return;
    const snapshot = JSON.stringify(data);
    saveQueue = saveQueue.then(async () => {
      try {
        await AsyncStorage.setItem(storageKey, snapshot);
        setSaveError(false);
      } catch (error) {
        console.error(error);
        setSaveError(true);
      }
    });
  }, [data, loaded, saveAttempt, storageKey]);

  useEffect(() => {
    if (!loaded || demoMode || !supportsLocalNotifications) return;
    let active = true;

    const sync = () => {
      reconcileReminders(habits).then(status => {
        if (active) setReminderStatus(status);
      }).catch(error => {
        console.error(error);
        if (active) setReminderStatus('error');
      });
    };

    sync();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
    });
    return () => {
      active = false;
      listener.remove();
    };
  }, [demoMode, habits, loaded, reminderAttempt]);

  const enableReminders = async () => {
    try {
      if (!await requestNotificationAccess()) await Linking.openSettings();
      setReminderAttempt(attempt => attempt + 1);
    } catch (error) {
      console.error(error);
      setReminderStatus('error');
    }
  };

  const setDarkMode = () => setData(prev => ({ ...prev, darkMode: !prev.darkMode }));

  /** @param {(habits: Habit[]) => Habit[]} update */
  const setHabits = (update) => setData(prev => ({ ...prev, habits: update(prev.habits) }));

  /** @param {(player: Player) => Player} update */
  const setPlayer = (update) => setData(prev => {
    const nextPlayer = update(prev.player);
    return nextPlayer === prev.player ? prev : { ...prev, player: nextPlayer };
  });

  /** @param {string} habitId */
  const toggleHabitToday = (habitId) => {
    const completionDate = new Date();
    const completionDay = getDateStr(completionDate);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setData(prev => {
      const index = prev.habits.findIndex(habit => habit.id === habitId);
      if (index < 0) return prev;

      const habit = prev.habits[index];
      if (!isHabitDueOnDate(habit, completionDate)) return prev;
      const isDone = habit.completedDates.includes(completionDay);
      const earnedGold = isDone ? (habit.goldRewardDate === completionDay ? GOLD_PER_HABIT : 0) : GOLD_PER_HABIT;
      if (isDone && prev.player.gold < earnedGold) return prev;

      const completedDates = isDone
        ? habit.completedDates.filter(date => date !== completionDay)
        : [...habit.completedDates, completionDay];
      const updatedHabit = { ...habit, completedDates, goldRewardDate: isDone ? null : completionDay };
      const { bestStreak } = calculateStreaks(updatedHabit);
      const updatedHabits = [...prev.habits];
      updatedHabits[index] = { ...updatedHabit, bestStreak };
      return { ...prev, habits: updatedHabits, player: applyHabitReward(prev.player, isDone, earnedGold) };
    });
  };

  const applyMissedPenalty = () => {
    const damage = calculateYesterdayDamage(habits) || 10;
    if (player.hp <= damage) {
      const message = 'You fainted! Lost 1 level and current XP. HP restored.';
      if (typeof window !== 'undefined' && window.alert) window.alert(message);
      else Alert.alert('Character fainted', message);
    }
    setPlayer(prev => {
      if (prev.hp <= damage) {
        return { ...prev, hp: prev.maxHp, xp: 0, level: Math.max(1, prev.level - 1) };
      }
      return { ...prev, hp: prev.hp - damage };
    });
  };

  const openCreateModal = () => {
    setEditingId(null); setName(''); setIcon(ICONS[0]); setColor(COLORS[0]);
    setFrequency('everyday'); setSelectedDays([1, 3, 5]);
    setDeadlineTime(''); setDeadlineError(''); setModalVisible(true);
  };

  /** @param {Habit} habit */
  const openEditModal = (habit) => {
    setEditingId(habit.id); setName(habit.name); setIcon(habit.icon); setColor(habit.color);
    setFrequency(habit.frequency); setSelectedDays(habit.selectedDays || [1, 3, 5]);
    setDeadlineTime(habit.deadlineTime ?? ''); setDeadlineError('');
    setSelectedHabit(null); setModalVisible(true);
  };

  const saveHabit = () => {
    if (!name.trim()) return Alert.alert('Eroare', 'Introdu un nume.');
    const minutes = parseDueTime(deadlineTime);
    if (deadlineTime.trim() && minutes == null) {
      setDeadlineError('Enter a valid time between 00:00 and 23:59.');
      return;
    }

    const fields = {
      name, icon, color, frequency, selectedDays,
      deadlineTime: minutes == null ? null : formatTime(minutes),
    };
    if (editingId) {
      setHabits(prev => prev.map(h => h.id === editingId ? { ...h, ...fields } : h));
    } else {
      const newHabit = { ...fields, id: Date.now().toString(), completedDates: [], bestStreak: 0 };
      setHabits(prev => [...prev, newHabit]);
    }
    setModalVisible(false);
  };

  /** @param {string} id */
  const deleteHabit = (id) => { setHabits(prev => prev.filter(h => h.id !== id)); setSelectedHabit(null); };

  /** @param {number} dayIndex */
  const toggleWeekday = (dayIndex) => {
    setSelectedDays(prev => prev.includes(dayIndex) ? prev.filter(d => d !== dayIndex) : [...prev, dayIndex]);
  };

  const dueTodayHabits = habits.filter(h => h.frequency === 'everyday' || (h.selectedDays && h.selectedDays.includes(todayDayIndex)));

  const theme = getAvatarTheme(player.avatarId, darkMode);

  if (!loaded) {
    return (
      <SafeAreaView style={[styles.container, styles.loading, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.text }}>
          {loadError ? 'Your progress could not be loaded.' : 'Loading your progress…'}
        </Text>
        {loadError && (
          <TouchableOpacity accessibilityRole="button" onPress={() => {
            setLoadError(false);
            setLoadAttempt(attempt => attempt + 1);
          }}>
            <Text style={[styles.retry, { color: theme.accent }] }>Retry</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      <RPGHeader player={player} darkMode={darkMode} setDarkMode={setDarkMode} theme={theme} />

      {saveError && (
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.saveError}
          onPress={() => setSaveAttempt(attempt => attempt + 1)}
        >
          <Text style={{ color: '#FF9C81' }}>Progress could not be saved. Tap to retry.</Text>
        </TouchableOpacity>
      )}
      {(reminderStatus === 'permission' || reminderStatus === 'error') && (
        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.reminderNotice, { backgroundColor: theme.card, borderBottomColor: theme.border }]}
          onPress={reminderStatus === 'permission' ? enableReminders : () => setReminderAttempt(attempt => attempt + 1)}
        >
          <Text style={{ color: theme.text }}>
            {reminderStatus === 'permission' ? 'Enable habit reminders' : 'Could not schedule reminders. Tap to retry.'}
          </Text>
        </TouchableOpacity>
      )}
      <ScrollView key={activeTab} style={styles.content} keyboardShouldPersistTaps="handled">
        {activeTab === 'Today' && (
          <View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Due Today ({WEEKDAYS[todayDayIndex]})</Text>
            {dueTodayHabits.length === 0 ? (
              <Text style={{ color: theme.subtext, marginTop: 20 }}>No habits scheduled for today!</Text>
            ) : (
              dueTodayHabits.map(habit => {
                const isDone = habit.completedDates.includes(todayStr);
                const undoRequiresGold = isDone && habit.goldRewardDate === todayStr && player.gold < GOLD_PER_HABIT;
                const { currentStreak } = calculateStreaks(habit);
                return (
                  <TouchableOpacity key={habit.id} style={[styles.habitCard, { backgroundColor: theme.card, borderLeftColor: habit.color }]} accessibilityRole="checkbox" accessibilityState={{ checked: isDone, disabled: undoRequiresGold }} disabled={undoRequiresGold} onPress={() => toggleHabitToday(habit.id)}>
                    <View style={styles.habitLeft}>
                      <Ionicons name={habit.icon} size={24} color={habit.color} />
                      <View style={{ marginLeft: 12, flexShrink: 1 }}>
                        <Text style={[styles.habitName, { color: theme.text, textDecorationLine: isDone ? 'line-through' : 'none' }]}>{habit.name}</Text>
                        <Text style={{ color: theme.subtext, fontSize: 12 }}>
                          {undoRequiresGold ? 'Earn ' + (GOLD_PER_HABIT - player.gold) + ' more gold to undo' : 'Streak: ' + currentStreak + ' days'}
                        </Text>
                        <HabitTimingBadge deadlineTime={habit.deadlineTime} theme={theme} />
                        {!isDone && <Text style={{ color: theme.gold, fontSize: 12 }}>+20 XP / +{GOLD_PER_HABIT} gold</Text>}
                      </View>
                    </View>
                    <Ionicons name={isDone ? 'checkbox' : 'square-outline'} size={28} color={isDone ? theme.accent : theme.subtext} />
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {activeTab === 'Habits' && (
          <View>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>All Habits</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="New habit" style={[styles.addBtn, { backgroundColor: theme.accent }]} onPress={openCreateModal}>
                <Ionicons name="add" size={20} color={theme.onAccent} />
                <Text style={{ color: theme.onAccent, fontWeight: 'bold', marginLeft: 4 }}>New</Text>
              </TouchableOpacity>
            </View>

            {habits.map(habit => {
              const { currentStreak, bestStreak } = calculateStreaks(habit);
              return (
                <TouchableOpacity key={habit.id} style={[styles.habitCard, { backgroundColor: theme.card, borderLeftColor: habit.color }]} onPress={() => setSelectedHabit(habit)}>
                  <View style={styles.habitLeft}>
                    <Ionicons name={habit.icon} size={24} color={habit.color} />
                    <View style={{ marginLeft: 12, flexShrink: 1 }}>
                      <Text style={[styles.habitName, { color: theme.text }]}>{habit.name}</Text>
                      <Text style={{ color: theme.subtext, fontSize: 12 }}>{habit.frequency === 'everyday' ? 'Every day' : habit.selectedDays.map(d => WEEKDAYS[d]).join(', ')}</Text>
                      <HabitTimingBadge deadlineTime={habit.deadlineTime} theme={theme} />
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#FF6B6B', fontWeight: 'bold' }}>🔥 {currentStreak}</Text>
                    <Text style={{ color: theme.subtext, fontSize: 11 }}>Best: {bestStreak}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {activeTab === 'Stats' && (
          <View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Consistency & Analytics</Text>
            <CalendarHeatmap habits={habits} theme={theme} />

            {habits.map(habit => {
              const { currentStreak, bestStreak } = calculateStreaks(habit);
              const totalDone = habit.completedDates.length;
              const rate = Math.min(100, Math.round((totalDone / 14) * 100));
              return (
                <View key={habit.id} style={[styles.statCard, { backgroundColor: theme.card }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.habitName, { color: theme.text }]}>{habit.name}</Text>
                    <Text style={{ color: habit.color, fontWeight: 'bold' }}>{rate}% (14d rate)</Text>
                  </View>
                  <Text style={{ color: theme.subtext, fontSize: 12, marginTop: 6 }}>Total: {totalDone} | Streak: {currentStreak} | Best: {bestStreak}</Text>
                </View>
              );
            })}

            <TouchableOpacity style={styles.damageBtn} onPress={applyMissedPenalty}>
              <Text style={{ color: '#FF6B6B', fontWeight: 'bold' }}>Test Missed-Day Penalty (-HP)</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'Shop' && (
          <AvatarShop player={player} theme={theme} onBuy={id => setPlayer(prev => buyAvatar(prev, id))} />
        )}

        {activeTab === 'Character' && (
          <CharacterPanel
            player={player}
            theme={theme}
            onRename={name => setPlayer(prev => ({ ...prev, name }))}
            onEquip={id => setPlayer(prev => equipAvatar(prev, id))}
          />
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.editor, { backgroundColor: theme.card }]} contentContainerStyle={styles.modalBox} keyboardShouldPersistTaps="handled">
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{editingId ? 'Edit Habit' : 'Create Habit'}</Text>
            <TextInput placeholder="Habit name" placeholderTextColor={theme.subtext} value={name} onChangeText={setName} style={[styles.input, { color: theme.text, borderColor: theme.border }]} />
            <HabitTimingFields
              theme={theme}
              deadlineTime={deadlineTime}
              onDeadlineChange={value => {
                setDeadlineTime(value);
                if (deadlineError) setDeadlineError('');
              }}
              error={deadlineError}
              supportsReminders={supportsLocalNotifications}
            />
            <Text style={[styles.label, { color: theme.subtext }]}>Color</Text>
            <View style={styles.selectorRow}>{COLORS.map(c => <TouchableOpacity key={c} onPress={() => setColor(c)} style={[styles.colorCircle, { backgroundColor: c, borderWidth: color === c ? 3 : 0, borderColor: theme.text }]} />)}</View>
            <Text style={[styles.label, { color: theme.subtext }]}>Icon</Text>
            <View style={styles.selectorRow}>{ICONS.map(ic => <TouchableOpacity key={ic} onPress={() => setIcon(ic)} style={[styles.iconBox, { backgroundColor: icon === ic ? color : 'transparent' }]}><Ionicons name={ic} size={20} color={icon === ic ? '#FFF' : theme.text} /></TouchableOpacity>)}</View>
            <Text style={[styles.label, { color: theme.subtext }]}>Frequency</Text>
            <View style={styles.selectorRow}>
              <TouchableOpacity style={[styles.freqBtn, frequency === 'everyday' && { backgroundColor: theme.accent }]} onPress={() => setFrequency('everyday')}><Text style={{ color: frequency === 'everyday' ? theme.onAccent : theme.text }}>Every Day</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.freqBtn, frequency === 'specific' && { backgroundColor: theme.accent }]} onPress={() => setFrequency('specific')}><Text style={{ color: frequency === 'specific' ? theme.onAccent : theme.text }}>Specific Days</Text></TouchableOpacity>
            </View>
            {frequency === 'specific' && (
              <View style={styles.selectorRow}>
                {WEEKDAYS.map((day, idx) => {
                  const active = selectedDays.includes(idx);
                  return <TouchableOpacity key={day} onPress={() => toggleWeekday(idx)} style={[styles.dayBtn, active && { backgroundColor: theme.accent }]}><Text style={{ color: active ? theme.onAccent : theme.text, fontSize: 12 }}>{day}</Text></TouchableOpacity>;
                })}
              </View>
            )}
            <View style={[styles.rowBetween, { marginTop: 20 }]}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}><Text style={{ color: theme.subtext }}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Save habit" onPress={saveHabit} style={[styles.saveBtn, { backgroundColor: theme.accent }]}><Text style={{ color: theme.onAccent, fontWeight: 'bold' }}>Save</Text></TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!selectedHabit} animationType="fade" transparent onRequestClose={() => setSelectedHabit(null)}>
        <View style={styles.modalOverlay}>
          {selectedHabit && (
            <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{selectedHabit.name}</Text>
              <Text style={{ color: theme.subtext, marginBottom: 12 }}>Streak: {calculateStreaks(selectedHabit).currentStreak} | Best: {calculateStreaks(selectedHabit).bestStreak}</Text>
              <Text style={[styles.label, { color: theme.text }]}>History:</Text>
              {selectedHabit.completedDates.length === 0 ? <Text style={{ color: theme.subtext }}>No completions yet.</Text> : selectedHabit.completedDates.map(d => <Text key={d} style={{ color: theme.accent, marginVertical: 2 }}>✔ {d}</Text>)}
              <View style={[styles.rowBetween, { marginTop: 24 }]}>
                <TouchableOpacity onPress={() => deleteHabit(selectedHabit.id)}><Text style={{ color: '#FF6B6B', fontWeight: 'bold' }}>Delete</Text></TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" onPress={() => openEditModal(selectedHabit)}><Text style={{ color: '#45B7D1', fontWeight: 'bold' }}>Edit</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setSelectedHabit(null)}><Text style={{ color: theme.text }}>Close</Text></TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      <View style={[styles.bottomNav, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        {TABS.map(tab => (
          <TouchableOpacity key={tab.name} style={styles.navItem} accessibilityRole="tab" accessibilityLabel={tab.name} accessibilityState={{ selected: activeTab === tab.name }} onPress={() => router.setParams({ tab: tab.name.toLowerCase() })}>
            <Ionicons name={tab.icon} size={22} color={activeTab === tab.name ? theme.accent : theme.subtext} />
            <Text style={{ color: activeTab === tab.name ? theme.accent : theme.subtext, fontSize: 12, marginTop: 2 }}>{tab.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  retry: { padding: 12 },
  saveError: { backgroundColor: '#482820', padding: 10, alignItems: 'center' },
  content: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  habitCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 10, marginBottom: 10, borderLeftWidth: 5 },
  habitLeft: { flex: 1, marginRight: 8, flexDirection: 'row', alignItems: 'center' }, habitName: { fontSize: 16, fontWeight: '600' },
  addBtn: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  statCard: { padding: 16, borderRadius: 10, marginBottom: 10 },
  damageBtn: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#FF6B6B', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  bottomNav: { flexDirection: 'row', height: 60, borderTopWidth: 1 }, navItem: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  reminderNotice: { padding: 12, borderBottomWidth: 1, alignItems: 'center' },
  editor: { flexGrow: 0, borderRadius: 12 },
  modalBox: { borderRadius: 12, padding: 20 }, input: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 6 },
  selectorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  colorCircle: { width: 28, height: 28, borderRadius: 14 }, iconBox: { padding: 8, borderRadius: 8 },
  freqBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#555' },
  dayBtn: { padding: 8, borderRadius: 6, borderWidth: 1, borderColor: '#555' },
  cancelBtn: { padding: 10 }, saveBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 }
});
