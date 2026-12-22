import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import PuanSecici from '../components/PuanSecici';
import { getDb } from '../db/database';
import type { PlayersStackParams } from '../navigation/PlayersStack';
import { colors, spacing } from '../theme';
import { getWeekStart } from '../utils/week';

interface Criterion {
  id: number;
  name: string;
  description: string;
}

export default function RatingScreen({
  route,
  navigation,
}: NativeStackScreenProps<PlayersStackParams, 'Rating'>) {
  const { playerId, playerName } = route.params;
  const { user } = useAuth();
  const weekStart = getWeekStart();

  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [error, setError] = useState('');

  // Haftalık kriterleri çek, bu hafta daha önce puan verilmişse formu doldur.
  useEffect(() => {
    if (!user) return;
    (async () => {
      const db = await getDb();
      const list = await db.getAllAsync<Criterion>(
        "SELECT id, name, description FROM criteria WHERE frequency = 'WEEKLY' ORDER BY sort_order",
      );
      setCriteria(list);

      const eski = await db.getAllAsync<{ criterion_id: number; score: number }>(
        `SELECT rs.criterion_id, rs.score
         FROM rating_scores rs
         JOIN ratings r ON r.id = rs.rating_id
         WHERE r.player_id = ? AND r.coach_id = ? AND r.week_start = ?`,
        [playerId, user.id, weekStart],
      );
      const dolu: Record<number, number> = {};
      eski.forEach((e) => {
        dolu[e.criterion_id] = e.score;
      });
      setScores(dolu);
    })();
  }, [playerId, user, weekStart]);

  async function kaydet() {
    if (!user) return;
    if (criteria.some((c) => !scores[c.id])) {
      setError('Tüm kriterlere puan ver.');
      return;
    }
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'INSERT OR IGNORE INTO ratings (player_id, coach_id, week_start) VALUES (?, ?, ?)',
        [playerId, user.id, weekStart],
      );
      const satir = await db.getFirstAsync<{ id: number }>(
        'SELECT id FROM ratings WHERE player_id = ? AND coach_id = ? AND week_start = ?',
        [playerId, user.id, weekStart],
      );
      for (const c of criteria) {
        await db.runAsync(
          'INSERT OR REPLACE INTO rating_scores (rating_id, criterion_id, score) VALUES (?, ?, ?)',
          [satir!.id, c.id, scores[c.id]],
        );
      }
    });
    navigation.goBack();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <Text style={styles.baslik}>{playerName}</Text>
      <Text style={styles.hafta}>Hafta: {weekStart}</Text>

      {criteria.map((c) => (
        <PuanSecici
          key={c.id}
          ad={c.name}
          aciklama={c.description}
          secili={scores[c.id]}
          onSec={(p) => setScores({ ...scores, [c.id]: p })}
        />
      ))}

      {error !== '' && <Text style={styles.hata}>{error}</Text>}

      <Pressable style={styles.buton} onPress={kaydet}>
        <Text style={styles.butonYazi}>Kaydet</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  baslik: { color: colors.text, fontSize: 22, fontWeight: '800' },
  hafta: { color: colors.muted, fontSize: 13 },
  hata: { color: colors.danger },
  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
});
