/** モンテカルロ法によるエクイティ計算。 */

import { cardToId, expandRangeKeys, type Combo } from "./cards";
import { evaluate7 } from "./evaluator";

export const TRIALS = 200_000;

export interface EquityInput {
  /** 自分のハンド（2 枚） */
  heroHand: readonly string[];
  /** ボード（0 / 3 / 4 / 5 枚） */
  board: readonly string[];
  /** 相手ごとのレンジキー（1〜3 人） */
  opponentRanges: readonly (readonly string[])[];
}

/** 全値とも 0〜100 の百分率 */
export interface EquityResult {
  equity: number;
  winRate: number;
  chopRate: number;
}

export type EquityErrorCode =
  /** 使用済みのカードを除くと、相手のレンジが空になる */
  | "EMPTY_RANGE"
  /** 全員に重複なくハンドを配れない */
  | "IMPOSSIBLE_DEAL";

export class EquityError extends Error {
  constructor(readonly code: EquityErrorCode) {
    super(code);
    this.name = "EquityError";
  }
}

/** 全員に重複なくハンドを配れる組み合わせが存在するかを判定する。 */
function canDeal(ranges: readonly Combo[][]): boolean {
  // 候補の少ないレンジから順に割り当て、探索量を抑える
  const ordered = [...ranges].sort((a, b) => a.length - b.length);
  const used = new Set<number>();

  const assign = (i: number): boolean => {
    if (i === ordered.length) return true;
    for (const [c1, c2] of ordered[i]) {
      if (used.has(c1) || used.has(c2)) continue;
      used.add(c1).add(c2);
      if (assign(i + 1)) return true;
      used.delete(c1);
      used.delete(c2);
    }
    return false;
  };
  return assign(0);
}

/**
 * 自分のエクイティ・勝率・チョップ率を求める。
 *
 * @param random 0 以上 1 未満の乱数を返す関数（テストで結果を固定するために差し替える）
 */
export function calculateEquity(
  { heroHand, board, opponentRanges }: EquityInput,
  random: () => number = Math.random,
): EquityResult {
  const hero = heroHand.map(cardToId);
  const boardIds = board.map(cardToId);
  const known = new Set([...hero, ...boardIds]);

  const ranges = opponentRanges.map((keys) =>
    expandRangeKeys(keys).filter(
      ([c1, c2]) => !known.has(c1) && !known.has(c2),
    ),
  );
  if (ranges.some((range) => range.length === 0)) {
    throw new EquityError("EMPTY_RANGE");
  }
  if (!canDeal(ranges)) throw new EquityError("IMPOSSIBLE_DEAL");

  const deck = Uint8Array.from({ length: 52 }, (_, id) => id).filter(
    (id) => !known.has(id),
  );

  // 評価する 7 枚: 先頭 2 枚が手札、残り 5 枚がボード
  const cards = new Uint8Array(7);
  cards.set(boardIds, 2);
  const firstDraw = 2 + boardIds.length;

  // カードを最後に配った回の番号。今回の番号と同じなら使用中
  const dealtAt = new Uint32Array(52);
  let deal = 0;

  /** 全員分のハンドを等確率で選び、カードが重複したら false を返す。 */
  const hands: Combo[] = ranges.map((range) => range[0]);
  const dealHands = (): boolean => {
    deal++;
    for (let i = 0; i < ranges.length; i++) {
      const range = ranges[i];
      const hand = range[Math.floor(random() * range.length)];
      if (dealtAt[hand[0]] === deal || dealtAt[hand[1]] === deal) return false;
      dealtAt[hand[0]] = deal;
      dealtAt[hand[1]] = deal;
      hands[i] = hand;
    }
    return true;
  };

  let wins = 0;
  let chops = 0;
  let share = 0;
  for (let trial = 0; trial < TRIALS; trial++) {
    // 重複したら全員分を引き直す。後の相手だけを引き直すと、入力順で分布が偏るため
    while (!dealHands());

    for (let i = firstDraw; i < 7; i++) {
      let card: number;
      do {
        card = deck[Math.floor(random() * deck.length)];
      } while (dealtAt[card] === deal);
      dealtAt[card] = deal;
      cards[i] = card;
    }

    cards[0] = hero[0];
    cards[1] = hero[1];
    const heroScore = evaluate7(cards);

    let tied = 0; // 自分と同点の相手の数
    let lost = false;
    for (let i = 0; i < hands.length && !lost; i++) {
      cards[0] = hands[i][0];
      cards[1] = hands[i][1];
      const score = evaluate7(cards);
      if (score > heroScore) lost = true;
      else if (score === heroScore) tied++;
    }
    if (lost) continue;

    if (tied === 0) wins++;
    else chops++;
    share += 1 / (tied + 1); // 同点の人数でポットを分ける
  }

  const percent = (count: number) => (count / TRIALS) * 100;
  return {
    equity: percent(share),
    winRate: percent(wins),
    chopRate: percent(chops),
  };
}
