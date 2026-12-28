import { describe, expect, test } from "vitest";
import {
  calculateJamPoints,
  defaultPaidPlaces,
  entryPoints,
  PLAY_MINUTES,
  rankFactor,
  sizeFactor,
  timePoints,
} from "../src/pages/jam/jam";

// 期待値は公式 note の掲載値。70 エントリーの 1.62 だけは同じ記事の式（1.6147）と
// 合わないため、式を優先して対象から除く
test.each([
  [10, 0.5],
  [20, 0.76],
  [30, 0.97],
  [50, 1.32],
  [100, 2],
  [300, 2],
])("%i エントリーの規模係数は %f", (entries, factor) => {
  expect(sizeFactor(entries)).toBeCloseTo(factor, 2);
});

test("入賞 5 名の順位係数", () => {
  [1, 0.6, 0.5, 0.4, 0.3].forEach((factor, i) =>
    expect(rankFactor(i + 1, 5)).toBeCloseTo(factor),
  );
});

test("入賞 2 名でも 2 位の係数を計算できる", () => {
  expect(rankFactor(2, 2)).toBe(0.6);
});

test("エントリー pt の上限は 10pt", () => {
  expect([1, 2, 3].map(entryPoints)).toEqual([5, 10, 10]);
});

test("入賞人数は 15% の切り上げ", () => {
  expect([1, 20, 30, 100].map(defaultPaidPlaces)).toEqual([1, 3, 5, 15]);
});

test("時間効率 pt は 1 時間から 6 時間まで", () => {
  expect([PLAY_MINUTES[0], PLAY_MINUTES.at(-1)]).toEqual([60, 360]);
  expect([60, 120, 165, 240, 360].map(timePoints)).toEqual([
    -54, -23, 0, 39, 100,
  ]);
  expect(() => timePoints(50)).toThrow(RangeError);
});

describe("calculateJamPoints", () => {
  const conditions = { entries: 20, paidPlaces: 3, entryCount: 1 };

  test.each([
    [120, 58],
    [240, 120],
  ])("公式の計算例: 20 人・%i 分で優勝すると %i pt", (minutes, total) => {
    expect(calculateJamPoints({ ...conditions, minutes })[0].total).toBe(total);
  });

  test("端数がちょうど 0.5 の成績 pt は切り上げる", () => {
    // 200 * (0.6 - 0.3 * 7 / 24) = 102.5
    const points = calculateJamPoints({
      ...conditions,
      entries: 167,
      paidPlaces: 26,
      minutes: 180,
    });
    expect(points[8].result).toBe(103);
  });

  test("成績 pt と時間効率 pt の合計が負なら、エントリー pt だけになる", () => {
    const points = calculateJamPoints({ ...conditions, minutes: 60 });
    expect(points.map(({ total }) => total)).toEqual([27, 5, 5]);
  });
});
