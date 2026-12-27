/**
 * 7 枚のカードから最も強い 5 枚の役を判定する。
 *
 * スコア = (役の種別 << 20) | 同じ役どうしの比較値（大きいほど強い）
 *   役の種別: 8=ストレートフラッシュ, 7=フォーカード, 6=フルハウス, 5=フラッシュ,
 *             4=ストレート, 3=スリーカード, 2=ツーペア, 1=ワンペア, 0=ハイカード
 *   比較値:   ランク番号（0=2 … 12=A）を強さに効く順に 4 ビットずつ上位から詰めた値
 *
 * ランクの集合は 13 ビットの整数で表す（ビット k = ランク番号 k がある）。
 */

// ランクの集合 → ストレートの最上位ランク（なければ -1）
const STRAIGHT_TOP = new Int8Array(8192).fill(-1);
// ランクの集合 → 要素数
const RANK_COUNT = new Uint8Array(8192);

for (let bits = 0; bits < 8192; bits++) {
  RANK_COUNT[bits] = RANK_COUNT[bits >> 1] + (bits & 1);
  // A-2-3-4-5 は 5 ハイのストレートとして扱う
  if ((bits & 0x100f) === 0x100f) STRAIGHT_TOP[bits] = 3;
  for (let top = 4; top < 13; top++) {
    const mask = 0b11111 << (top - 4);
    if ((bits & mask) === mask) STRAIGHT_TOP[bits] = top;
  }
}

/** 集合の中で最も高いランク番号を返す（空集合は不可）。 */
function topRank(bits: number): number {
  return 31 - Math.clz32(bits);
}

/** 高い方から count 個のランクを、shift の位置から 4 ビットずつ詰める。 */
function packTop(bits: number, count: number, shift: number): number {
  let packed = 0;
  for (let i = 0; i < count; i++) {
    const rank = topRank(bits);
    packed |= rank << (shift - 4 * i);
    bits ^= 1 << rank;
  }
  return packed;
}

// スートごとのランクの集合（呼び出しのたびに確保しないよう使い回す）
const suitRanks = new Uint16Array(4);

/** cards の先頭 7 枚のスコアを返す。 */
export function evaluate7(cards: Uint8Array): number {
  // n 枚以上あるランクの集合
  let any = 0;
  let pairs = 0;
  let trips = 0;
  let quads = 0;
  suitRanks.fill(0);
  for (let i = 0; i < 7; i++) {
    const bit = 1 << (cards[i] >> 2);
    quads |= trips & bit;
    trips |= pairs & bit;
    pairs |= any & bit;
    any |= bit;
    suitRanks[cards[i] & 3] |= bit;
  }

  // フラッシュが成立する 7 枚では、フォーカードとフルハウスは成立しない
  for (let s = 0; s < 4; s++) {
    const ranks = suitRanks[s];
    if (RANK_COUNT[ranks] >= 5) {
      const top = STRAIGHT_TOP[ranks];
      return top >= 0 ? (8 << 20) | top : (5 << 20) | packTop(ranks, 5, 16);
    }
  }

  if (quads) {
    return (7 << 20) | (topRank(quads) << 16) | packTop(any ^ quads, 1, 12);
  }

  if (trips) {
    const rank = topRank(trips);
    // 残りのペア（2 組目のスリーカードを含む）があればフルハウス
    const rest = pairs ^ (1 << rank);
    if (rest) return (6 << 20) | (rank << 16) | (topRank(rest) << 12);
  }

  const straightTop = STRAIGHT_TOP[any];
  if (straightTop >= 0) return (4 << 20) | straightTop;

  if (trips) {
    return (3 << 20) | (topRank(trips) << 16) | packTop(any ^ trips, 2, 12);
  }

  if (pairs) {
    const first = topRank(pairs);
    const rest = pairs ^ (1 << first);
    if (!rest) return (1 << 20) | (first << 16) | packTop(any ^ pairs, 3, 12);
    // ペアが 3 組ある場合、3 組目はキッカーの候補になる
    const second = topRank(rest);
    const kickers = any ^ (1 << first) ^ (1 << second);
    return (2 << 20) | (first << 16) | (second << 12) | packTop(kickers, 1, 8);
  }

  return packTop(any, 5, 16);
}
