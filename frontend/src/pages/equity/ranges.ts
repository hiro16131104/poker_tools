/** 13×13 のレンジ表で使うキーと集計。 */

const RANKS = [..."AKQJT98765432"];
const TOTAL_COMBOS = 1326; // C(52,2)

export type Range = ReadonlySet<string>;

/** レンジ表のキーを左上から順に並べたもの（右上がスーテッド、左下がオフスート） */
export const RANGE_KEYS = RANKS.flatMap((row, r) =>
  RANKS.map((col, c) => {
    if (r === c) return row + col;
    return r < c ? `${row}${col}s` : `${col}${row}o`;
  }),
);

export type RangeKeyType = "pair" | "suited" | "offsuit";

export function rangeKeyType(key: string): RangeKeyType {
  if (key.length === 2) return "pair";
  return key.endsWith("s") ? "suited" : "offsuit";
}

const COMBOS: Record<RangeKeyType, number> = {
  pair: 6,
  suited: 4,
  offsuit: 12,
};

/** 選択中のハンドの割合とコンボ数 */
export function rangeSummary(range: Range): string {
  let total = 0;
  for (const key of range) total += COMBOS[rangeKeyType(key)];
  return `${((total / TOTAL_COMBOS) * 100).toFixed(1)}%・${total}コンボ`;
}
