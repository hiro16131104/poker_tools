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

/** 計算方法をモンテカルロ法に固定して計算する */
const simulate = (hero: string, board: string, ...ranges: string[]) =>
  calculateEquity(
    {
      heroHand: cards(hero),
      board: cards(board),
      opponentRanges: ranges.map(cards),
    },
    seededRandom(),
    0,
  );

describe("結果が確定している場面", () => {
  test("必勝", () => {
    expect(calc("Ad 7s", "9s 9h 8s 8h 7d", "K7o")).toEqual({
      equity: 100,
      winRate: 100,
      chopRate: 0,
      exact: true,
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

describe("計算方法の切り替え", () => {
  test("組み合わせが少なければ全通りを調べる", () => {
    // KQs は 3 通り。残り 44 枚のうち K 2 枚と Q 3 枚で逆転される
    const result = calc("As Ad", "Kh 8c 5d 2s", "KQs");
    expect(result.exact).toBe(true);
    expect(result.winRate).toBeCloseTo((39 / 44) * 100, 10);
    expect(result.chopRate).toBe(0);
  });

  test("組み合わせが多ければモンテカルロ法で近似する", () => {
    expect(calc("As Ah", "", "KK").exact).toBe(false);
  });

  test.each([
    ["フロップ・相手 1 人", "Ah Kh", "2c 7d Js", ["AA QQ JJ AKs AQs AKo"]],
    ["ターン・相手 2 人", "Ah Kh", "2h 7h Js Tc", ["QQ JJ AKo", "AA QJs TT"]],
    ["リバー・相手 3 人", "Ah Kh", "2h 7d Js Tc Kd", ["QQ AKo", "AA AKo", "TT KQs"]],
  ])("2 つの方法の結果が一致する: %s", (_name, hero, board, ranges) => {
    const exact = calc(hero, board, ...ranges);
    const approx = simulate(hero, board, ...ranges);
    expect(exact.exact).toBe(true);
    expect(approx.exact).toBe(false);
    for (const key of ["equity", "winRate", "chopRate"] as const)
      expect(Math.abs(exact[key] - approx[key])).toBeLessThan(0.25);
  });
});

// 期待値は概数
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
      const args = ["Ks Kh", "Qs Jh 8d 4c 3s", ...ranges] as const;
      expect(calc(...args).winRate).toBeCloseTo((6 / 42) * 100, 10);
      const { winRate } = simulate(...args);
      expect(Math.abs(winRate - (6 / 42) * 100)).toBeLessThan(0.25);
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
