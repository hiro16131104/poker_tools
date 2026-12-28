/** POKER Jam Ranking（Season 3 以降）のポイント計算。 */

/** 延べエントリー数の上限（一覧が長くなりすぎないようにするため） */
export const MAX_ENTRIES = 9999;

/** 時間効率 pt の早見表。1 時間から 15 分刻みで、最後は 6 時間以上（公式は式ではなく表で公表） */
const TIME_POINTS = [
  -54, -43, -38, -30, -23, -15, -7, 0, 8, 16, 23, 31, 39, 46, 54, 62, 69, 77,
  85, 92, 100,
];

/** プレイ時間（分）の選択肢 */
export const PLAY_MINUTES = TIME_POINTS.map((_, i) => 60 + i * 15);

export function timePoints(minutes: number): number {
  const i = PLAY_MINUTES.indexOf(minutes);
  if (i < 0) throw new RangeError(`早見表にないプレイ時間: ${minutes}`);
  return TIME_POINTS[i];
}

/** エントリー pt。1 回につき 5pt で、上限は 10pt */
export function entryPoints(entryCount: number): number {
  return Math.min(10, 5 * entryCount);
}

/** 上位 15% の入賞人数。端数の扱いは公表されていないため、切り上げとする */
export function defaultPaidPlaces(entries: number): number {
  return Math.ceil((entries * 15) / 100);
}

/** 規模係数。延べ 100 エントリー以上で最大の 2.0 になる */
export function sizeFactor(entries: number): number {
  return Math.min(2, 2 * (entries / 100) ** 0.6);
}

/** 順位係数。2 位の 0.60 から最下位入賞の 0.30 まで等間隔で下がる */
export function rankFactor(rank: number, paidPlaces: number): number {
  if (rank === 1) return 1;
  // 入賞 2 名のときの 2 位は公表されていないため、0.60 とする
  if (rank === 2) return 0.6;
  return 0.6 - (0.3 * (rank - 2)) / (paidPlaces - 2);
}

export interface JamConditions {
  /** 延べエントリー数（リエントリーを含む） */
  entries: number;
  paidPlaces: number;
  /** 自分のエントリー回数 */
  entryCount: number;
  /** プレイ時間（分） */
  minutes: number;
}

export interface JamPoints {
  rank: number;
  result: number;
  total: number;
}

/** 入賞した順位ごとの獲得ポイント */
export function calculateJamPoints({
  entries,
  paidPlaces,
  entryCount,
  minutes,
}: JamConditions): JamPoints[] {
  const entry = entryPoints(entryCount);
  const time = timePoints(minutes);
  return Array.from({ length: paidPlaces }, (_, i) => {
    const rank = i + 1;
    // 端数の扱いは公表されていないため、四捨五入とする（公式の計算例とは一致する）
    const raw = 100 * sizeFactor(entries) * rankFactor(rank, paidPlaces);
    // 102.5 が計算誤差で 102.4999… になっても切り上げられるよう、わずかに足す
    const result = Math.round(raw + 1e-9);
    return { rank, result, total: entry + Math.max(0, result + time) };
  });
}
