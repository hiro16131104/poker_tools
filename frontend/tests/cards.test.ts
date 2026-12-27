import { describe, expect, test } from "vitest";
import { cardToId, expandRangeKey, expandRangeKeys } from "../src/equity/cards";

describe("cardToId", () => {
  test.each([
    ["2s", 0],
    ["2c", 3],
    ["Td", 34],
    ["Ks", 44],
    ["Ah", 49],
    ["Ac", 51],
  ])("%s → %i", (card, id) => expect(cardToId(card)).toBe(id));

  test("52 枚すべてが異なる 0〜51 の ID になる", () => {
    const ids = [..."AKQJT98765432"].flatMap((r) =>
      [..."shdc"].map((s) => cardToId(r + s)),
    );
    expect(ids.sort((a, b) => a - b)).toEqual([...Array(52).keys()]);
  });

  test.each(["", "A", "Ax", "1s", "Ahh"])("不正な文字列 %j は例外", (card) =>
    expect(() => cardToId(card)).toThrow(),
  );
});

describe("expandRangeKey", () => {
  test("ポケットペアは同ランク・異スートの 6 通り", () => {
    const combos = expandRangeKey("AA");
    expect(new Set(combos.map(String)).size).toBe(6);
    for (const [a, b] of combos) {
      expect([a >> 2, b >> 2]).toEqual([12, 12]);
      expect(a & 3).not.toBe(b & 3);
    }
  });

  test("スーテッドは全スートの 4 通り", () => {
    const combos = expandRangeKey("AKs");
    expect(combos.map(([a]) => a & 3)).toEqual([0, 1, 2, 3]);
    for (const [a, b] of combos) {
      expect([a >> 2, b >> 2]).toEqual([12, 11]);
      expect(a & 3).toBe(b & 3);
    }
  });

  test("オフスートは異スートの 12 通り", () => {
    const combos = expandRangeKey("AKo");
    expect(new Set(combos.map(String)).size).toBe(12);
    for (const [a, b] of combos) {
      expect([a >> 2, b >> 2]).toEqual([12, 11]);
      expect(a & 3).not.toBe(b & 3);
    }
  });

  test.each(["", "AAKK", "AAs", "AK", "AKx"])("不正なキー %j は例外", (key) =>
    expect(() => expandRangeKey(key)).toThrow(),
  );
});

describe("expandRangeKeys", () => {
  test("複数のキーをまとめる", () => {
    expect(expandRangeKeys([])).toHaveLength(0);
    expect(expandRangeKeys(["AA", "AKs", "AKo"])).toHaveLength(22);
  });

  test("重複したキーと表記順違いは 1 つにまとめる", () => {
    expect(expandRangeKeys(["AA", "AA"])).toHaveLength(6);
    expect(expandRangeKeys(["AKs", "KAs"])).toHaveLength(4);
    expect(expandRangeKeys(["AKo", "KAo"])).toHaveLength(12);
  });
});
