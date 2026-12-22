import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import { colors, spacing } from '../theme';

interface Duyuru {
  id: number;
  title: string;
  body: string;
  created_at: string; // "2026-12-20 19:30:00"
  yazar: string | null;
}

export default function AnnouncementsScreen() {
  const { user } = useAuth();
  const koc = user?.role === 'coach';

  const [liste, setListe] = useState<Duyuru[]>([]);
  const [formAcik, setFormAcik] = useState(false);
  const [baslik, setBaslik] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [hata, setHata] = useState('');

  async function yukle() {
    const db = await getDb();
    const satirlar = await db.getAllAsync<Duyuru>(
      `SELECT a.id, a.title, a.body, a.created_at, u.full_name AS yazar
       FROM announcements a
       LEFT JOIN users u ON u.id = a.created_by
       ORDER BY a.id DESC`,
    );
    setListe(satirlar);
  }

  useFocusEffect(
    useCallback(() => {
      yukle();
    }, []),
  );

  async function yayinla() {
    if (!baslik.trim() || !mesaj.trim()) {
      setHata('Başlık ve mesaj boş olamaz.');
      return;
    }
    const db = await getDb();
    await db.runAsync('INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)', [
      baslik.trim(),
      mesaj.trim(),
      user?.id ?? null,
    ]);
    setBaslik('');
    setMesaj('');
    setHata('');
    setFormAcik(false);
    yukle();
  }

  function sil(id: number) {
    Alert.alert('Duyuruyu sil', 'Bu duyuru silinecek. Emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const db = await getDb();
          await db.runAsync('DELETE FROM announcements WHERE id = ?', [id]);
          yukle();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      {koc && (
        <View style={{ marginBottom: spacing.md }}>
          {!formAcik ? (
            <Pressable style={styles.buton} onPress={() => setFormAcik(true)}>
              <Text style={styles.butonYazi}>+ Yeni Duyuru</Text>
            </Pressable>
          ) : (
            <View style={styles.kart}>
              <TextInput
                style={styles.input}
                placeholder="Başlık"
                placeholderTextColor={colors.muted}
                value={baslik}
                onChangeText={setBaslik}
              />
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                placeholder="Mesaj"
                placeholderTextColor={colors.muted}
                value={mesaj}
                onChangeText={setMesaj}
                multiline
              />
              {hata !== '' && <Text style={styles.hata}>{hata}</Text>}
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Pressable style={[styles.buton, { flex: 1 }]} onPress={yayinla}>
                  <Text style={styles.butonYazi}>Yayınla</Text>
                </Pressable>
                <Pressable style={[styles.vazgec, { flex: 1 }]} onPress={() => setFormAcik(false)}>
                  <Text style={styles.vazgecYazi}>Vazgeç</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}

      <FlatList
        data={liste}
        keyExtractor={(d) => String(d.id)}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}
        ListEmptyComponent={<Text style={styles.bos}>Henüz duyuru yok.</Text>}
        renderItem={({ item }) => (
          <View style={styles.kart}>
            <Text style={styles.baslik}>{item.title}</Text>
            <Text style={styles.govde}>{item.body}</Text>
            <View style={styles.alt}>
              <Text style={styles.meta}>
                {item.yazar ?? 'Koç'} · {item.created_at.slice(0, 10)}
              </Text>
              {koc && (
                <Pressable onPress={() => sil(item.id)}>
                  <Text style={styles.sil}>Sil</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md, paddingTop: spacing.lg * 2 },
  kart: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.sm,
  },
  baslik: { color: colors.text, fontSize: 16, fontWeight: '700' },
  govde: { color: colors.text, fontSize: 14, lineHeight: 20 },
  alt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { color: colors.muted, fontSize: 12 },
  sil: { color: colors.danger, fontWeight: '700', fontSize: 13 },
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
  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 15, fontWeight: '700' },
  vazgec: { borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  vazgecYazi: { color: colors.muted, fontWeight: '700' },
  bos: { color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
});
