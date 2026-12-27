/**
 * カードとハンドレンジの表現。
 *
 * カード ID = ランク番号 * 4 + スート番号（0〜51）
 *   ランク番号: 0='2', 1='3', ..., 12='A'
 *   スート番号: 0='s', 1='h', 2='d', 3='c'
 */

const RANKS = "23456789TJQKA";
const SUITS = "shdc";

/** 2 枚のカード ID（大きい順） */
export type Combo = readonly [number, number];

/** カード文字列（例: "Ah"）をカード ID に変換する。 */
export function cardToId(card: string): number {
  const rank = RANKS.indexOf(card[0]);
  const suit = SUITS.indexOf(card[1]);
  if (card.length !== 2 || rank < 0 || suit < 0) {
    throw new Error(`不正なカード文字列: ${card}`);
  }
  return rank * 4 + suit;
}

/** レンジキー（"AA" / "AKs" / "AKo"）を 2 枚の組み合わせに展開する。 */
export function expandRangeKey(key: string): Combo[] {
  const r1 = RANKS.indexOf(key[0]);
  const r2 = RANKS.indexOf(key[1]);
  const type = key.slice(2);
  const isPair = r1 === r2 && type === "";
  const isNonPair = r1 !== r2 && (type === "s" || type === "o");
  if (r1 < 0 || r2 < 0 || !(isPair || isNonPair)) {
    throw new Error(`不正なレンジキー: ${key}`);
  }

  const high = Math.max(r1, r2) * 4;
  const low = Math.min(r1, r2) * 4;
  const combos: Combo[] = [];
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (isPair ? s1 > s2 : (s1 === s2) === (type === "s")) {
        combos.push([high + s1, low + s2]);
      }
    }
  }
  return combos;
}

/**
 * 複数のレンジキーを展開する。
 * 同じ組み合わせ（"AKs" と "KAs" など）は 1 つにまとめ、抽選確率の偏りを防ぐ。
 */
export function expandRangeKeys(keys: readonly string[]): Combo[] {
  const combos = new Map<number, Combo>();
  for (const combo of keys.flatMap(expandRangeKey)) {
    combos.set(combo[0] * 52 + combo[1], combo);
  }
  return [...combos.values()];
}
