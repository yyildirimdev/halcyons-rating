import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import type { CoachReviewStackParams } from '../navigation/CoachReviewStack';
import { colors, spacing } from '../theme';
import { getWeekStart } from '../utils/week';

interface KocSatiri {
  id: number;
  full_name: string;
  yapildi: number; // bu hafta değerlendirildi mi (0/1)
}

// Oyuncu, kendi biriminin (ofans/defans) koçlarını görür ve haftalık değerlendirir.
export default function CoachReviewListScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<CoachReviewStackParams>>();
  const [koclar, setKoclar] = useState<KocSatiri[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      (async () => {
        const db = await getDb();
        const oyuncu = await db.getFirstAsync<{ id: number }>('SELECT id FROM players WHERE user_id = ?', [user.id]);
        const satirlar = await db.getAllAsync<KocSatiri>(
          `SELECT u.id, u.full_name,
                  EXISTS (SELECT 1 FROM coach_reviews cr
                          WHERE cr.coach_id = u.id AND cr.player_id = ? AND cr.week_start = ?) AS yapildi
           FROM users u
           WHERE u.role = 'coach' AND u.unit = ?
           ORDER BY u.full_name`,
          [oyuncu?.id ?? -1, getWeekStart(), user.unit],
        );
        setKoclar(satirlar);
      })();
    }, [user]),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.baslik}>Koçlarım</Text>
      <Text style={styles.alt}>
        {user?.unit === 'OFF' ? 'Ofans' : 'Defans'} koçlarını haftada bir kez değerlendirebilirsin.
      </Text>
      <FlatList
        data={koclar}
        keyExtractor={(k) => String(k.id)}
        contentContainerStyle={{ gap: spacing.sm, marginTop: spacing.md }}
        ListEmptyComponent={<Text style={styles.bos}>Koç bulunamadı.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.satir}
            onPress={() => navigation.navigate('Form', { coachId: item.id, coachName: item.full_name })}
          >
            <Text style={styles.isim}>{item.full_name}</Text>
            <Text style={{ color: item.yapildi ? '#16A34A' : colors.primary, fontWeight: '700' }}>
              {item.yapildi ? '✓ Bu hafta yapıldı' : 'Değerlendir →'}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md, paddingTop: spacing.lg * 2 },
  baslik: { color: colors.text, fontSize: 24, fontWeight: '800' },
  alt: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  satir: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
  },
  isim: { color: colors.text, fontSize: 16, fontWeight: '700' },
  bos: { color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
});
