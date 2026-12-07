import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { REMINDER_MINUTES } from '../utils/habitTiming';

/**
 * @param {{
 *   theme: import('../types').Theme,
 *   deadlineTime: string,
 *   onDeadlineChange: (value: string) => void,
 *   error: string,
 *   supportsReminders: boolean,
 * }} props
 */
export default function HabitTimingFields({ theme, deadlineTime, onDeadlineChange, error, supportsReminders }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.text }]}>Deadline (optional)</Text>
      <TextInput
        accessibilityLabel="Deadline time"
        placeholder="08:30"
        placeholderTextColor={theme.subtext}
        value={deadlineTime}
        onChangeText={onDeadlineChange}
        maxLength={5}
        autoCapitalize="none"
        style={[styles.input, { color: theme.text, borderColor: theme.border }]}
      />
      <Text accessibilityLiveRegion="polite" style={{ color: error ? theme.danger : theme.subtext }}>
        {error || 'Use 24-hour time, such as 08:30 or 18:00.'}
      </Text>
      {!!deadlineTime.trim() && (
        <Text style={[styles.explanation, { color: theme.subtext }]}>
          {supportsReminders
            ? 'An unfinished habit triggers a reminder ' + REMINDER_MINUTES + ' minutes before its deadline.'
            : 'The iOS and Android app can remind you ' + REMINDER_MINUTES + ' minutes before the deadline.'}
        </Text>
      )}
    </View>
  );
}

/** @param {{ deadlineTime?: string | null, theme: import('../types').Theme }} props */
export function HabitTimingBadge({ deadlineTime, theme }) {
  if (!deadlineTime) return null;
  return (
    <View style={[styles.badge, { borderColor: theme.border }]}>
      <Ionicons name="alarm-outline" size={14} color={theme.subtext} />
      <Text style={[styles.badgeText, { color: theme.text }]}>By {deadlineTime} · {REMINDER_MINUTES} min reminder</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginVertical: 8 },
  label: { fontWeight: '700', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, minHeight: 44, paddingHorizontal: 10, marginBottom: 5 },
  explanation: { fontSize: 12, marginTop: 6 },
  badge: { alignSelf: 'flex-start', marginTop: 6, paddingVertical: 4, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 6 },
  badgeText: { flexShrink: 1, fontSize: 11 },
});
