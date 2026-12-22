import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import PuanSecici from '../components/PuanSecici';
import { getDb } from '../db/database';
import type { CoachReviewStackParams } from '../navigation/CoachReviewStack';
import { colors, spacing } from '../theme';
import { getWeekStart } from '../utils/week';

interface KocKriteri {
  id: number;
  name: string;
  description: string;
}

export default function CoachReviewFormScreen({
  route,
  navigation,
}: NativeStackScreenProps<CoachReviewStackParams, 'Form'>) {
  const { coachId, coachName } = route.params;
  const { user } = useAuth();
  const weekStart = getWeekStart();

  const [oyuncuId, setOyuncuId] = useState<number | null>(null);
  const [kriterler, setKriterler] = useState<KocKriteri[]>([]);
  const [puanlar, setPuanlar] = useState<Record<number, number>>({});
  const [hata, setHata] = useState('');

  // Kriterleri çek; bu hafta bu koça daha önce puan verildiyse formu doldur.
  useEffect(() => {
    if (!user) return;
    (async () => {
      const db = await getDb();
      const o = await db.getFirstAsync<{ id: number }>('SELECT id FROM players WHERE user_id = ?', [user.id]);
      setOyuncuId(o?.id ?? null);

      const liste = await db.getAllAsync<KocKriteri>(
        'SELECT id, name, description FROM coach_criteria ORDER BY sort_order',
      );
      setKriterler(liste);

      if (o) {
        const eski = await db.getAllAsync<{ criterion_id: number; score: number }>(
          `SELECT s.criterion_id, s.score
           FROM coach_review_scores s
           JOIN coach_reviews cr ON cr.id = s.review_id
           WHERE cr.player_id = ? AND cr.coach_id = ? AND cr.week_start = ?`,
          [o.id, coachId, weekStart],
        );
        const dolu: Record<number, number> = {};
        eski.forEach((e) => {
          dolu[e.criterion_id] = e.score;
        });
        setPuanlar(dolu);
      }
    })();
  }, [user, coachId, weekStart]);

  async function kaydet() {
    if (!oyuncuId) {
      setHata('Oyuncu kaydın bulunamadı.');
      return;
    }
    if (kriterler.some((k) => !puanlar[k.id])) {
      setHata('Tüm kriterlere puan ver.');
      return;
    }
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'INSERT OR IGNORE INTO coach_reviews (player_id, coach_id, week_start) VALUES (?, ?, ?)',
        [oyuncuId, coachId, weekStart],
      );
      const satir = await db.getFirstAsync<{ id: number }>(
        'SELECT id FROM coach_reviews WHERE player_id = ? AND coach_id = ? AND week_start = ?',
        [oyuncuId, coachId, weekStart],
      );
      for (const k of kriterler) {
        await db.runAsync(
          'INSERT OR REPLACE INTO coach_review_scores (review_id, criterion_id, score) VALUES (?, ?, ?)',
          [satir!.id, k.id, puanlar[k.id]],
        );
      }
    });
    navigation.goBack();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <Text style={styles.baslik}>{coachName}</Text>
      <Text style={styles.hafta}>Hafta: {weekStart}</Text>

      {kriterler.map((k) => (
        <PuanSecici
          key={k.id}
          ad={k.name}
          aciklama={k.description}
          secili={puanlar[k.id]}
          onSec={(p) => setPuanlar({ ...puanlar, [k.id]: p })}
        />
      ))}

      {hata !== '' && <Text style={styles.hata}>{hata}</Text>}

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
