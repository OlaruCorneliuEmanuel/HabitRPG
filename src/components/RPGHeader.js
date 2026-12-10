import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAvatar } from '../utils/character';

/** @param {{ player: import('../types').Player, darkMode: boolean, setDarkMode: () => void, theme: import('../types').Theme }} props */
export default function RPGHeader({ player, darkMode, setDarkMode, theme }) {
  const avatar = getAvatar(player.avatarId);
  const hpPercent = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const xpPercent = Math.max(0, Math.min(100, player.xp));

  // Valori animate care rețin progresul curent
  const [hpAnim] = useState(() => new Animated.Value(hpPercent));
  const [xpAnim] = useState(() => new Animated.Value(xpPercent));
  const [levelScale] = useState(() => new Animated.Value(1));
  const prevLevel = useRef(player.level);

  // Animație fluidă pentru bara de HP
  useEffect(() => {
    Animated.timing(hpAnim, {
      toValue: hpPercent,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [hpAnim, hpPercent]);

  // Animație fluidă pentru bara de XP
  useEffect(() => {
    Animated.timing(xpAnim, {
      toValue: xpPercent,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [xpAnim, xpPercent]);

  // Efect de "bounce" când crești în nivel
  useEffect(() => {
    if (player.level > prevLevel.current) {
      Animated.sequence([
        Animated.timing(levelScale, {
          toValue: 1.15,
          duration: 180,
          useNativeDriver: false,
        }),
        Animated.spring(levelScale, {
          toValue: 1,
          friction: 4,
          useNativeDriver: false,
        }),
      ]).start();
    }
    prevLevel.current = player.level;
  }, [levelScale, player.level]);

  // Convertim valorile numerice (0..100) în procente ('0%'..'100%')
  const hpWidth = hpAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const xpWidth = xpAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.rpgHeader, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
      <View style={styles.rpgTopRow}>
        <Animated.View style={[styles.avatarBox, { transform: [{ scale: levelScale }] }]}>
          <Ionicons name={avatar.icon} size={32} color={theme.accent} />
          <View style={styles.avatarCopy}>
            <Text style={[styles.levelText, { color: theme.text }]} numberOfLines={1}>{player.name}</Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>Level {player.level} / {avatar.name}</Text>
          </View>
        </Animated.View>
        <View style={styles.gold}>
          <Ionicons name="ellipse" size={12} color={theme.gold} />
          <Text style={[styles.goldText, { color: theme.gold }]}>{player.gold} G</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Toggle color theme" onPress={setDarkMode} style={styles.themeBtn}>
          <Ionicons name={darkMode ? 'sunny' : 'moon'} size={22} color={theme.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.barsContainer}>
        <View style={styles.barRow}>
          <Text style={[styles.barLabel, { color: '#FF6B6B' }]}>HP {player.hp}/{player.maxHp}</Text>
          <View style={[styles.barBg, { backgroundColor: theme.border }]}>
            <Animated.View style={[styles.barFill, { width: hpWidth, backgroundColor: '#FF6B6B' }]} />
          </View>
        </View>
        <View style={styles.barRow}>
          <Text style={[styles.barLabel, { color: theme.accent }]}>XP {player.xp}/100</Text>
          <View style={[styles.barBg, { backgroundColor: theme.border }]}>
            <Animated.View style={[styles.barFill, { width: xpWidth, backgroundColor: theme.accent }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rpgHeader: { padding: 16, borderBottomWidth: 1 },
  rpgTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatarBox: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  avatarCopy: { marginLeft: 10, flex: 1 },
  gold: { flexDirection: 'row', gap: 5, alignItems: 'center', marginLeft: 8 },
  goldText: { fontWeight: '700' },
  levelText: { fontSize: 18, fontWeight: 'bold' },
  themeBtn: { padding: 6 },
  barsContainer: { marginTop: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  barLabel: { width: 85, fontSize: 12, fontWeight: 'bold' },
  barBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%' },
});
