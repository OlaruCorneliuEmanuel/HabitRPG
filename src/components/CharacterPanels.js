import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AVATARS, getAvatar, GOLD_PER_HABIT } from '../utils/character';

/** @typedef {import('../types').Avatar} Avatar */
/** @typedef {import('../types').Player} Player */
/** @typedef {import('../types').Theme} Theme */

/** @param {{ avatar: Avatar, large?: boolean }} props */
function AvatarIcon({ avatar, large = false }) {
  return (
    <View style={[styles.icon, large && styles.largeIcon, { backgroundColor: avatar.color + '25' }]}>
      <Ionicons name={avatar.icon} size={large ? 34 : 24} color={avatar.color} />
    </View>
  );
}

/** @param {{ avatar: Avatar, theme: Theme, action: string, detail: string, onPress: () => void, disabled: boolean }} props */
function AvatarRow({ avatar, theme, action, detail, onPress, disabled }) {
  return (
    <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <AvatarIcon avatar={avatar} />
      <View style={styles.rowCopy}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>{avatar.name}</Text>
        <Text style={[styles.secondary, { color: theme.subtext }]}>{detail}</Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={action + ' ' + avatar.name}
        disabled={disabled}
        onPress={onPress}
        style={[styles.action, { backgroundColor: disabled ? theme.bg : theme.accent }]}
      >
        <Text style={{ color: disabled ? theme.subtext : theme.onAccent, fontWeight: '700' }}>{action}</Text>
      </TouchableOpacity>
    </View>
  );
}

/** @param {{ player: Player, theme: Theme, onBuy: (id: string) => void }} props */
export function AvatarShop({ player, theme, onBuy }) {
  return (
    <View style={styles.panel}>
      <Text style={[styles.title, { color: theme.text }]}>Avatar Shop</Text>
      <Text style={[styles.intro, { color: theme.subtext }]}>
        Complete a habit to earn {GOLD_PER_HABIT} gold. Spend it here to unlock new looks.
      </Text>
      {AVATARS.filter(avatar => avatar.price > 0).map(avatar => {
        const owned = player.ownedAvatars.includes(avatar.id);
        const shortfall = Math.max(0, avatar.price - player.gold);
        const detail = shortfall && !owned
          ? avatar.price + ' gold / ' + shortfall + ' more needed'
          : avatar.price + ' gold';

        return (
          <AvatarRow
            key={avatar.id}
            avatar={avatar}
            theme={theme}
            detail={detail}
            action={owned ? 'Owned' : 'Buy'}
            disabled={owned || shortfall > 0}
            onPress={() => onBuy(avatar.id)}
          />
        );
      })}
    </View>
  );
}

/** @param {{ player: Player, theme: Theme, onRename: (name: string) => void, onEquip: (id: string) => void }} props */
export function CharacterPanel({ player, theme, onRename, onEquip }) {
  const [name, setName] = useState(player.name);
  const trimmedName = name.trim();
  const canSave = trimmedName.length > 0 && trimmedName !== player.name;
  const save = () => {
    if (!canSave) return;
    onRename(trimmedName);
    setName(trimmedName);
  };

  return (
    <View style={styles.panel}>
      <Text style={[styles.title, { color: theme.text }]}>Character</Text>
      <View style={[styles.preview, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <AvatarIcon avatar={getAvatar(player.avatarId)} large />
        <View style={styles.rowCopy}>
          <Text style={[styles.title, { color: theme.text }]}>{player.name}</Text>
          <Text style={{ color: theme.subtext }}>Level {player.level} · {getAvatar(player.avatarId).name}</Text>
        </View>
      </View>
      <Text style={[styles.label, { color: theme.text }]}>Character name</Text>
      <View style={styles.form}>
        <TextInput
          accessibilityLabel="Character name"
          value={name}
          onChangeText={setName}
          onSubmitEditing={save}
          returnKeyType="done"
          maxLength={24}
          style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.card }]}
        />
        <TouchableOpacity
          accessibilityRole="button"
          disabled={!canSave}
          onPress={save}
          style={[styles.action, { backgroundColor: canSave ? theme.accent : theme.card }]}
        >
          <Text style={{ color: canSave ? theme.onAccent : theme.subtext, fontWeight: '700' }}>Save</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.label, { color: theme.text }]}>Unlocked avatars</Text>
      {AVATARS.filter(avatar => player.ownedAvatars.includes(avatar.id)).map(avatar => {
        const equipped = player.avatarId === avatar.id;
        return (
          <AvatarRow
            key={avatar.id}
            avatar={avatar}
            theme={theme}
            detail={equipped ? 'Shown on your player card' : 'Available to equip'}
            action={equipped ? 'Equipped' : 'Equip'}
            disabled={equipped}
            onPress={() => onEquip(avatar.id)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingBottom: 16 },
  title: { fontSize: 20, fontWeight: 'bold' },
  intro: { fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 12, padding: 16, marginTop: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  largeIcon: { width: 62, height: 62, borderRadius: 16 },
  rowCopy: { flex: 1 },
  secondary: { fontSize: 12, marginTop: 3 },
  action: { minHeight: 44, paddingHorizontal: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  form: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 44, paddingHorizontal: 12, fontSize: 16, borderRadius: 8, borderWidth: 1 },
});
