// Ham ölçümü 1-10 puana çeviren saf fonksiyonlar (veri tabanından bağımsız).

export type CriterionKind = 'RATING' | 'LIFT' | 'SPEED' | 'JUMP' | 'TIME';

const clamp = (n: number) => Math.max(1, Math.min(10, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

const KG_TO_LB = 2.20462;

// Speed Score = (kilo[lb] * 200) / (40 yard süresi)^4
export function speedScore(weightKg: number, seconds: number): number {
  return (weightKg * KG_TO_LB * 200) / Math.pow(seconds, 4);
}

/**
 * Ham değeri 1-10 puana çevirir.
 * target: o kriterde 10 puan sayılan değer.
 */
export function toScore(
  kind: CriterionKind,
  value: number,
  target: number,
  weightKg?: number,
): number {
  switch (kind) {
    case 'LIFT': // value = kaldırılan kg; oran = kg / vücut kilosu
      if (!weightKg) throw new Error('LIFT için oyuncu kilosu gerekli');
      return round1(clamp((value / weightKg / target) * 10));
    case 'SPEED': // value = 40 yard saniyesi
      if (!weightKg) throw new Error('SPEED için oyuncu kilosu gerekli');
      return round1(clamp((speedScore(weightKg, value) / target) * 10));
    case 'JUMP': // büyük iyi
      return round1(clamp((value / target) * 10));
    case 'TIME': // küçük iyi
      return round1(clamp((target / value) * 10));
    case 'RATING':
      return round1(clamp(value));
  }
}
