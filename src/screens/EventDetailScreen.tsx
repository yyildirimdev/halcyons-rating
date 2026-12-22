import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import HavaDurumu from '../components/HavaDurumu';
import { getDb } from '../db/database';
import type { CalendarStackParams } from '../navigation/CalendarStack';
import { colors, spacing } from '../theme';
import { uzunTarih } from '../utils/date';
import { turBul } from '../utils/etkinlik';

interface Etkinlik {
  id: number;
  title: string;
  type: string;
  start_at: string;
  location: string | null;
  note: string | null;
}

interface YoklamaSatiri {
  id: number;
  full_name: string;
  position: string;
  status: 'GELIYOR' | 'GELMIYOR' | null;
  excuse: string | null;
}

export default function EventDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<CalendarStackParams, 'Etkinlik'>) {
  const { eventId } = route.params;
  const { user } = useAuth();
  const koc = user?.role === 'coach';

  const [etkinlik, setEtkinlik] = useState<Etkinlik | null>(null);
  const [liste, setListe] = useState<YoklamaSatiri[]>([]); // koç görünümü: herkesin yoklaması
  const [oyuncuId, setOyuncuId] = useState<number | null>(null); // oyuncu görünümü: kendi kaydı
  const [durum, setDurum] = useState<'GELIYOR' | 'GELMIYOR' | null>(null);
  const [mazeret, setMazeret] = useState('');
  const [hata, setHata] = useState('');
  const [kayitli, setKayitli] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const db = await getDb();
        const e = await db.getFirstAsync<Etkinlik>(
          'SELECT id, title, type, start_at, location, note FROM events WHERE id = ?',
          [eventId],
        );
        setEtkinlik(e ?? null);

        if (koc) {
          const satirlar = await db.getAllAsync<YoklamaSatiri>(
            `SELECT p.id, p.full_name, p.position, a.status, a.excuse
             FROM players p
             LEFT JOIN attendance a ON a.player_id = p.id AND a.event_id = ?
             ORDER BY p.unit, p.full_name`,
            [eventId],
          );
          setListe(satirlar);
        } else if (user) {
          const o = await db.getFirstAsync<{ id: number }>('SELECT id FROM players WHERE user_id = ?', [user.id]);
          setOyuncuId(o?.id ?? null);
          if (o) {
            const y = await db.getFirstAsync<{ status: 'GELIYOR' | 'GELMIYOR'; excuse: string | null }>(
              'SELECT status, excuse FROM attendance WHERE event_id = ? AND player_id = ?',
              [eventId, o.id],
            );
            setDurum(y?.status ?? null);
            setMazeret(y?.excuse ?? '');
            setKayitli(!!y);
          }
        }
      })();
    }, [eventId, koc, user]),
  );

  async function yoklamaKaydet() {
    if (!oyuncuId || !durum) {
      setHata('Önce geliyorum ya da gelemiyorum seç.');
      return;
    }
    if (durum === 'GELMIYOR' && !mazeret.trim()) {
      setHata('Gelemiyorsan mazeretini yaz.');
      return;
    }
    const db = await getDb();
    await db.runAsync(
      'INSERT OR REPLACE INTO attendance (event_id, player_id, status, excuse) VALUES (?, ?, ?, ?)',
      [eventId, oyuncuId, durum, durum === 'GELMIYOR' ? mazeret.trim() : null],
    );
    setHata('');
    setKayitli(true);
  }

  function etkinligiSil() {
    Alert.alert('Etkinliği sil', 'Bu etkinlik ve yoklamaları silinecek. Emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const db = await getDb();
          await db.runAsync('DELETE FROM events WHERE id = ?', [eventId]);
          navigation.goBack();
        },
      },
    ]);
  }

  if (!etkinlik) return null;
  const [tarih, saat] = etkinlik.start_at.split(' ');
  const tur = turBul(etkinlik.type);
  const geliyor = liste.filter((l) => l.status === 'GELIYOR').length;
  const gelmiyor = liste.filter((l) => l.status === 'GELMIYOR').length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <View style={styles.kart}>
        <View style={[styles.rozet, { backgroundColor: tur.renk }]}>
          <Text style={styles.rozetYazi}>{tur.label}</Text>
        </View>
        <Text style={styles.baslik}>{etkinlik.title}</Text>
        <Text style={styles.tarih}>
          {uzunTarih(tarih)} · {saat}
        </Text>
        {etkinlik.location ? <Text style={styles.alt}>📍 {etkinlik.location}</Text> : null}
        {etkinlik.note ? <Text style={styles.alt}>{etkinlik.note}</Text> : null}
        <HavaDurumu tarih={tarih} />
      </View>

      {!koc && oyuncuId !== null && (
        <View style={styles.kart}>
          <Text style={styles.bolum}>Yoklama</Text>
          <View style={styles.satir}>
            <Pressable
              onPress={() => setDurum('GELIYOR')}
              style={[styles.secenek, durum === 'GELIYOR' && { backgroundColor: '#16A34A', borderColor: '#16A34A' }]}
            >
              <Text style={[styles.secenekYazi, durum === 'GELIYOR' && { color: '#fff' }]}>Geliyorum</Text>
            </Pressable>
            <Pressable
              onPress={() => setDurum('GELMIYOR')}
              style={[styles.secenek, durum === 'GELMIYOR' && { backgroundColor: colors.danger, borderColor: colors.danger }]}
            >
              <Text style={[styles.secenekYazi, durum === 'GELMIYOR' && { color: '#fff' }]}>Gelemiyorum</Text>
            </Pressable>
          </View>
          {durum === 'GELMIYOR' && (
            <TextInput
              style={styles.input}
              placeholder="Mazeretin"
              placeholderTextColor={colors.muted}
              value={mazeret}
              onChangeText={setMazeret}
            />
          )}
          {hata !== '' && <Text style={styles.hata}>{hata}</Text>}
          {kayitli && hata === '' && <Text style={styles.ok}>Yoklaman kayıtlı.</Text>}
          <Pressable style={styles.buton} onPress={yoklamaKaydet}>
            <Text style={styles.butonYazi}>Kaydet</Text>
          </Pressable>
        </View>
      )}

      {koc && (
        <View style={styles.kart}>
          <Text style={styles.bolum}>Yoklama</Text>
          <Text style={styles.alt}>
            Geliyor: {geliyor} · Gelemiyor: {gelmiyor} · Cevap vermeyen: {liste.length - geliyor - gelmiyor}
          </Text>
          {liste.map((o) => (
            <View key={o.id} style={styles.yoklamaSatir}>
              <View style={{ flex: 1 }}>
                <Text style={styles.isim}>{o.full_name}</Text>
                {o.status === 'GELMIYOR' && o.excuse ? <Text style={styles.mazeret}>Mazeret: {o.excuse}</Text> : null}
              </View>
              <Text style={{ color: o.status === 'GELIYOR' ? '#16A34A' : o.status === 'GELMIYOR' ? colors.danger : colors.muted, fontWeight: '700' }}>
                {o.status === 'GELIYOR' ? '✓ Geliyor' : o.status === 'GELMIYOR' ? '✕ Gelemiyor' : '— Cevap yok'}
              </Text>
            </View>
          ))}
        </View>
      )}

      {koc && (
        <Pressable style={styles.sil} onPress={etkinligiSil}>
          <Text style={styles.silYazi}>Etkinliği Sil</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  kart: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.sm,
  },
  rozet: { alignSelf: 'flex-start', borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  rozetYazi: { color: '#fff', fontSize: 12, fontWeight: '700' },
  baslik: { color: colors.text, fontSize: 22, fontWeight: '800' },
  tarih: { color: colors.primary, fontWeight: '700' },
  alt: { color: colors.muted, fontSize: 14 },
  bolum: { color: colors.text, fontSize: 16, fontWeight: '700' },
  satir: { flexDirection: 'row', gap: spacing.sm },
  secenek: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  secenekYazi: { color: colors.muted, fontWeight: '700' },
  input: {
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    fontSize: 15,
  },
  hata: { color: colors.danger },
  ok: { color: '#16A34A' },
  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
  yoklamaSatir: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  isim: { color: colors.text, fontSize: 15, fontWeight: '600' },
  mazeret: { color: colors.muted, fontSize: 12 },
  sil: { padding: spacing.md, alignItems: 'center' },
  silYazi: { color: colors.danger, fontWeight: '700' },
});
