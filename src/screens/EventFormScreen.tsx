import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import type { CalendarStackParams } from '../navigation/CalendarStack';
import { colors, spacing } from '../theme';
import { gunSecenekleri, saatGecerliMi } from '../utils/date';
import { EtkinlikTuru, TURLER } from '../utils/etkinlik';

export default function EventFormScreen({ navigation }: NativeStackScreenProps<CalendarStackParams, 'Ekle'>) {
  const { user } = useAuth();
  const gunler = gunSecenekleri(21);

  const [baslik, setBaslik] = useState('');
  const [tur, setTur] = useState<EtkinlikTuru>('ANTRENMAN');
  const [tarih, setTarih] = useState(gunler[0].value);
  const [saat, setSaat] = useState('18:00');
  const [yer, setYer] = useState('');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');

  async function kaydet() {
    if (!baslik.trim()) {
      setHata('Başlık boş olamaz.');
      return;
    }
    if (!saatGecerliMi(saat)) {
      setHata('Saat SS:DD biçiminde olmalı (örnek: 18:30).');
      return;
    }
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO events (title, type, start_at, location, note, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [baslik.trim(), tur, `${tarih} ${saat}`, yer.trim() || null, not.trim() || null, user?.id ?? null],
    );
    navigation.goBack();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <TextInput
        style={styles.input}
        placeholder="Başlık"
        placeholderTextColor={colors.muted}
        value={baslik}
        onChangeText={setBaslik}
      />

      <Text style={styles.etiket}>Tür</Text>
      <View style={styles.satir}>
        {TURLER.map((t) => (
          <Pressable key={t.key} onPress={() => setTur(t.key)} style={[styles.chip, tur === t.key && styles.chipAktif]}>
            <Text style={[styles.chipYazi, tur === t.key && styles.chipYaziAktif]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.etiket}>Gün</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {gunler.map((g) => (
          <Pressable
            key={g.value}
            onPress={() => setTarih(g.value)}
            style={[styles.chip, tarih === g.value && styles.chipAktif]}
          >
            <Text style={[styles.chipYazi, tarih === g.value && styles.chipYaziAktif]}>{g.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.etiket}>Saat (SS:DD)</Text>
      <TextInput
        style={styles.input}
        placeholder="18:00"
        placeholderTextColor={colors.muted}
        value={saat}
        onChangeText={setSaat}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />

      <TextInput
        style={styles.input}
        placeholder="Yer (isteğe bağlı)"
        placeholderTextColor={colors.muted}
        value={yer}
        onChangeText={setYer}
      />
      <TextInput
        style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
        placeholder="Not (isteğe bağlı)"
        placeholderTextColor={colors.muted}
        value={not}
        onChangeText={setNot}
        multiline
      />

      {hata !== '' && <Text style={styles.hata}>{hata}</Text>}

      <Pressable style={styles.buton} onPress={kaydet}>
        <Text style={styles.butonYazi}>Kaydet</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  etiket: { color: colors.muted, fontSize: 13, fontWeight: '600' },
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
  hata: { color: colors.danger },
  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
});
