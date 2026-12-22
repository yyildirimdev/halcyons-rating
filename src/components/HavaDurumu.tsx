import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme';
import { GunHavasi, haftalikHava, havaYazisi } from '../utils/hava';

// Verilen günün İzmir hava tahminini gösterir. 7 günden uzak ya da internet yoksa hiçbir şey çizmez.
export default function HavaDurumu({ tarih }: { tarih: string }) {
  const [hava, setHava] = useState<GunHavasi | null>(null);

  useEffect(() => {
    let aktif = true;
    haftalikHava()
      .then((h) => {
        if (aktif) setHava(h[tarih] ?? null);
      })
      .catch(() => {
        if (aktif) setHava(null);
      });
    return () => {
      aktif = false;
    };
  }, [tarih]);

  if (!hava) return null;
  return (
    <Text style={styles.yazi}>
      ☁ İzmir: {hava.max}° / {hava.min}° · {havaYazisi(hava.kod)} · Yağış %{hava.yagis}
    </Text>
  );
}

const styles = StyleSheet.create({
  yazi: { color: colors.muted, fontSize: 13 },
});
