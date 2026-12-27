import { expect, test } from "vitest";
import { expandRangeKeys } from "../src/equity/cards";
import { RANGE_KEYS, rangeSummary } from "../src/pages/equity/ranges";

test("レンジ表は 169 種類で、全ハンドを重複なく表す", () => {
  expect(new Set(RANGE_KEYS).size).toBe(169);
  expect(expandRangeKeys(RANGE_KEYS)).toHaveLength(1326);
  // 左上から AA, AKs …、2 行目は AKo から始まる
  expect(RANGE_KEYS.slice(0, 2)).toEqual(["AA", "AKs"]);
  expect(RANGE_KEYS.slice(13, 15)).toEqual(["AKo", "KK"]);
});

test("割合とコンボ数", () => {
  expect(rangeSummary(new Set(RANGE_KEYS))).toBe("100.0%・1326コンボ");
  expect(rangeSummary(new Set(["AA", "AKs", "AKo"]))).toBe("1.7%・22コンボ");
});
