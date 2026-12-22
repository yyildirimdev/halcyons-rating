import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getDb } from '../db/database';
import { CriterionKind, toScore } from '../db/scoring';
import type { PlayersStackParams } from '../navigation/PlayersStack';
import { colors, spacing } from '../theme';
import { bugunStr } from '../utils/date';

interface Test {
  id: number;
  name: string;
  kind: Exclude<CriterionKind, 'RATING'>;
  target: number;
}

const ISTEK: Record<Test['kind'], string> = {
  LIFT: 'Kaldırılan ağırlık (kg)',
  SPEED: '40 yard süresi (saniye)',
  JUMP: 'Mesafe (cm)',
  TIME: 'Süre (saniye)',
};

export default function TestEntryScreen({
  route,
  navigation,
}: NativeStackScreenProps<PlayersStackParams, 'Test'>) {
  const { playerId, playerName } = route.params;
  const [testler, setTestler] = useState<Test[]>([]);
  const [secili, setSecili] = useState<Test | null>(null);
  const [metin, setMetin] = useState('');
  const [kilo, setKilo] = useState<number | null>(null);
  const [hata, setHata] = useState('');

  useEffect(() => {
    (async () => {
      const db = await getDb();
      const liste = await db.getAllAsync<Test>(
        "SELECT id, name, kind, target FROM criteria WHERE frequency = 'PERIODIC' ORDER BY sort_order",
      );
      setTestler(liste);
      setSecili(liste[0] ?? null);
      const o = await db.getFirstAsync<{ weight_kg: number | null }>('SELECT weight_kg FROM players WHERE id = ?', [
        playerId,
      ]);
      setKilo(o?.weight_kg ?? null);
    })();
  }, [playerId]);

  // Virgüllü girişi de kabul et (4,85 -> 4.85)
  const deger = parseFloat(metin.replace(',', '.'));
  const gecerli = !isNaN(deger) && deger > 0;
  const kiloGerekli = secili && (secili.kind === 'LIFT' || secili.kind === 'SPEED');
  const onizleme =
    secili && gecerli && (!kiloGerekli || kilo) ? toScore(secili.kind, deger, secili.target, kilo ?? undefined) : null;

  async function kaydet() {
    if (!secili) return;
    if (!gecerli) {
      setHata('Geçerli bir sayı gir.');
      return;
    }
    if (kiloGerekli && !kilo) {
      setHata('Bu oyuncunun kilosu kayıtlı değil.');
      return;
    }
    const puan = toScore(secili.kind, deger, secili.target, kilo ?? undefined);
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO test_results (player_id, criterion_id, value, score, weight_kg_at_test, tested_at) VALUES (?, ?, ?, ?, ?, ?)',
      [playerId, secili.id, deger, puan, kilo, bugunStr()],
    );
    navigation.goBack();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <Text style={styles.baslik}>{playerName}</Text>
      <Text style={styles.alt}>Kilo: {kilo ?? '-'} kg</Text>

      <View style={styles.satir}>
        {testler.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => {
              setSecili(t);
              setMetin('');
              setHata('');
            }}
            style={[styles.chip, secili?.id === t.id && styles.chipAktif]}
          >
            <Text style={[styles.chipYazi, secili?.id === t.id && styles.chipYaziAktif]}>{t.name}</Text>
          </Pressable>
        ))}
      </View>

      {secili && (
        <>
          <Text style={styles.etiket}>{ISTEK[secili.kind]}</Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            value={metin}
            onChangeText={setMetin}
          />
          {onizleme !== null && (
            <Text style={styles.onizleme}>
              Puan: {onizleme.toFixed(1)} / 10
              {secili.kind === 'LIFT' && kilo ? `  (kilosunun ${(deger / kilo).toFixed(2)} katı)` : ''}
            </Text>
          )}
        </>
      )}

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
  alt: { color: colors.muted, fontSize: 13 },
  satir: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipAktif: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipYazi: { color: colors.muted, fontWeight: '600' },
  chipYaziAktif: { color: colors.primaryText },
  etiket: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    fontSize: 18,
  },
  onizleme: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  hata: { color: colors.danger },
  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
});
