// Open-Meteo: ücretsiz, anahtarsız hava durumu API'si. İzmir için 7 günlük tahmin.
export interface GunHavasi {
  max: number;
  min: number;
  yagis: number; // yağış ihtimali (%)
  kod: number; // WMO hava kodu
}

const URL =
  'https://api.open-meteo.com/v1/forecast?latitude=38.4237&longitude=27.1428' +
  '&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&timezone=Europe%2FIstanbul&forecast_days=7';

let onbellek: Record<string, GunHavasi> | null = null;

// Tarih -> hava bilgisi sözlüğü döndürür. Uygulama açık kaldığı sürece bir kere çeker.
export async function haftalikHava(): Promise<Record<string, GunHavasi>> {
  if (onbellek) return onbellek;
  const yanit = await fetch(URL);
  if (!yanit.ok) throw new Error('Hava durumu alınamadı');
  const veri = await yanit.json();

  const sonuc: Record<string, GunHavasi> = {};
  (veri.daily.time as string[]).forEach((tarih, i) => {
    sonuc[tarih] = {
      max: Math.round(veri.daily.temperature_2m_max[i]),
      min: Math.round(veri.daily.temperature_2m_min[i]),
      yagis: veri.daily.precipitation_probability_max[i] ?? 0,
      kod: veri.daily.weathercode[i],
    };
  });
  onbellek = sonuc;
  return sonuc;
}

// WMO hava kodunu Türkçe kısa yazıya çevirir.
export function havaYazisi(kod: number): string {
  if (kod === 0) return 'Açık';
  if (kod <= 2) return 'Az bulutlu';
  if (kod === 3) return 'Bulutlu';
  if (kod === 45 || kod === 48) return 'Sisli';
  if (kod >= 51 && kod <= 57) return 'Çiseleme';
  if (kod >= 61 && kod <= 67) return 'Yağmurlu';
  if (kod >= 71 && kod <= 77) return 'Karlı';
  if (kod >= 80 && kod <= 82) return 'Sağanak';
  if (kod >= 95) return 'Gök gürültülü fırtına';
  return 'Değişken';
}
