import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { REMINDER_OPTIONS } from '../utils/habitTiming';

/**
 * @param {{
 *   theme: import('../types').Theme,
 *   dueTime: string,
 *   onDueTimeChange: (value: string) => void,
 *   reminder: number | null,
 *   onReminderChange: (value: number | null) => void,
 *   supportsReminders: boolean,
 * }} props
 */
export default function HabitTimingFields({ theme, dueTime, onDueTimeChange, reminder, onReminderChange, supportsReminders }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.text }]}>Due by (optional)</Text>
      <TextInput
        accessibilityLabel="Due time"
        placeholder="09:00"
        placeholderTextColor={theme.subtext}
        value={dueTime}
        onChangeText={onDueTimeChange}
        maxLength={5}
        autoCapitalize="none"
        style={[styles.input, { color: theme.text, borderColor: theme.border }]}
      />
      <Text style={{ color: theme.subtext }}>Use 24-hour time, such as 09:00 or 18:30.</Text>
      {!!dueTime.trim() && (
        <>
          <Text style={[styles.label, { color: theme.text }]}>Remind me</Text>
          <View style={styles.choices}>
            {REMINDER_OPTIONS.map(option => {
              const selected = reminder === option;
              const label = option == null ? 'Off' : option === 0 ? 'At deadline' : option + ' min before';
              return (
                <TouchableOpacity
                  key={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onReminderChange(option)}
                  style={[styles.option, { backgroundColor: selected ? theme.accent : theme.card, borderColor: theme.border }]}
                >
                  <Text style={{ color: selected ? theme.onAccent : theme.text }}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {!supportsReminders && <Text style={{ color: theme.subtext }}>The web app saves your reminder settings locally. System alerts are available in the iOS and Android app.</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 4 },
  label: { fontWeight: '700', marginVertical: 8 },
  input: { borderWidth: 1, borderRadius: 8, minHeight: 44, paddingHorizontal: 10, marginBottom: 5 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  option: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, minHeight: 44, justifyContent: 'center' },
});
