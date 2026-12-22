import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import type { PlayersStackParams } from '../navigation/PlayersStack';
import { colors, spacing } from '../theme';

interface PlayerRow {
  id: number;
  full_name: string;
  jersey_no: number | null;
  position: string;
  unit: 'OFF' | 'DEF';
}

type Filter = 'ALL' | 'OFF' | 'DEF';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Hepsi' },
  { key: 'OFF', label: 'Ofans' },
  { key: 'DEF', label: 'Defans' },
];

export default function PlayersScreen() {
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<PlayersStackParams>>();
  const koc = user?.role === 'coach';

  // Ekrana her dönüldüğünde listeyi veri tabanından tazeler.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const db = await getDb();
        const rows = await db.getAllAsync<PlayerRow>(
          'SELECT id, full_name, jersey_no, position, unit FROM players ORDER BY unit, position, full_name',
        );
        if (active) setPlayers(rows);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const visible = filter === 'ALL' ? players : players.filter((p) => p.unit === filter);

  return (
    <View style={styles.container}>
      <Text style={styles.ipucu}>
        {koc ? 'Gelişimi görmek ve puan vermek için oyuncuya dokun' : 'Gelişimi görmek için oyuncuya dokun'}
      </Text>
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.chip, filter === f.key && styles.chipActive]}
          >
            <Text style={[styles.chipText, filter === f.key && styles.chipTextActive]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}
        ListEmptyComponent={<Text style={styles.empty}>Oyuncu bulunamadı.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() =>
              navigation.navigate('Detay', { playerId: item.id, playerName: item.full_name })
            }
          >
            <View style={[styles.jerseyKutu, { borderColor: item.unit === 'OFF' ? colors.off : colors.def }]}>
              <Text style={styles.jersey}>{item.jersey_no ?? '-'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.full_name}</Text>
              <Text style={styles.pos}>{item.position}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: item.unit === 'OFF' ? colors.off : colors.def }]}>
              <Text style={styles.badgeText}>{item.unit === 'OFF' ? 'Ofans' : 'Defans'}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md, paddingTop: spacing.lg * 2 },
  ipucu: { color: colors.muted, fontSize: 12, marginBottom: spacing.sm },
  filters: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.muted, fontWeight: '600' },
  chipTextActive: { color: colors.primaryText },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
  },
  jerseyKutu: { width: 48, height: 48, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  jersey: { color: colors.text, fontSize: 20, fontWeight: '900' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  pos: { color: colors.muted, fontSize: 13 },
  badge: { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
});
