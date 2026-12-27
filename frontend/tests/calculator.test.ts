import { describe, expect, test } from "vitest";
import {
  calculateEquity,
  type EquityErrorCode,
} from "../src/equity/calculator";

/** 結果を固定するための、シード付き乱数（mulberry32） */
function seededRandom(seed = 1): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const cards = (text: string) => text.split(" ").filter(Boolean);
const calc = (hero: string, board: string, ...ranges: string[]) =>
  calculateEquity(
    {
      heroHand: cards(hero),
      board: cards(board),
      opponentRanges: ranges.map(cards),
    },
    seededRandom(),
  );

describe("結果が確定している場面", () => {
  test("必勝", () => {
    expect(calc("Ad 7s", "9s 9h 8s 8h 7d", "K7o")).toEqual({
      equity: 100,
      winRate: 100,
      chopRate: 0,
    });
  });

  test("必敗", () => {
    expect(calc("Kd 7s", "9s 9h 8s 8h 7d", "A7o").equity).toBe(0);
  });

  test("3 人の引き分けはポットを 3 等分する", () => {
    const { equity, winRate, chopRate } = calc(
      "2s 3s",
      "Ah Kh Qh Jh Th",
      "44",
      "55",
    );
    expect(equity).toBeCloseTo(100 / 3, 6);
    expect(winRate).toBe(0);
    expect(chopRate).toBe(100);
  });
});

// 期待値は Python 版のテストと同じ概数
describe("プリフロップ", () => {
  test.each([
    ["As Ah", ["KK"], 82],
    ["As Kh", ["AA"], 7],
    ["As Ah", ["KK", "QQ"], 67],
  ])("%s vs %j → 約 %i%%", (hero, ranges, expected) => {
    const { equity } = calc(hero, "", ...ranges);
    expect(Math.abs(equity - expected)).toBeLessThan(1.5);
  });
});

describe("相手どうしのカードが重複するレンジ", () => {
  // 自分の KK は 22 に勝ち AA に負けるので、勝率 = 両者とも 22 になる確率。
  // 有効な組は 22/22 が 6 通り、AA/22 が 36 通りなので 6/42 になる
  test.each([[["22 AA", "22"]], [["22", "22 AA"]]])(
    "入力順 %j によらず等確率で配る",
    (ranges) => {
      const { winRate } = calc("Ks Kh", "Qs Jh 8d 4c 3s", ...ranges);
      expect(Math.abs(winRate - (6 / 42) * 100)).toBeLessThan(0.5);
    },
  );
});

describe("配れない組み合わせ", () => {
  test.each<[string, EquityErrorCode, string, string, string[]]>([
    ["レンジが空になる", "EMPTY_RANGE", "As Ah", "Ks Kh Kd", ["KK"]],
    ["2 人とも AA", "IMPOSSIBLE_DEAL", "Ah Kd", "", ["AA", "AA"]],
    ["3 人とも AA", "IMPOSSIBLE_DEAL", "Ks Kh", "", ["AA", "AA", "AA"]],
  ])("%s", (_name, code, hero, board, ranges) =>
    expect(() => calc(hero, board, ...ranges)).toThrow(
      expect.objectContaining({ code }),
    ),
  );
});
