import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  calculateStack,
  EMPTY_INPUTS,
  formatNum,
  parseNum,
  unitAmount,
} from "../src/pages/stack/stack";
import { loadInputs, saveInputs } from "../src/pages/stack/storage";

test.each([
  ["", "", null],
  ["12000", "12,000", 12000],
  ["1,2345", "12,345", 12345],
  ["007a", "7", 7],
  ["0", "0", 0],
])("入力 %j は %j と表示し、%j と読む", (input, formatted, value) => {
  expect(formatNum(input)).toBe(formatted);
  expect(parseNum(formatted)).toBe(value);
});

describe("calculateStack", () => {
  const inputs = { stack: "10,000", sb: "100", bb: "200", ante: true };

  test("アンティの有無で M 値が変わる", () => {
    expect(calculateStack(inputs)).toEqual({
      bbs: 50,
      m: 20,
      bbInvalid: false,
    });
    expect(calculateStack({ ...inputs, ante: false }).m).toBeCloseTo(33.33, 2);
  });

  test("SB が未入力でも BB 換算は計算する", () => {
    expect(calculateStack({ ...inputs, sb: "" })).toEqual({
      bbs: 50,
      m: null,
      bbInvalid: false,
    });
  });

  test("BB が 0 ならエラー、未入力ならエラーにしない", () => {
    expect(calculateStack({ ...inputs, bb: "0" })).toEqual({
      bbs: null,
      m: null,
      bbInvalid: true,
    });
    expect(calculateStack({ ...inputs, bb: "" }).bbInvalid).toBe(false);
  });

  test("調整の単位", () => {
    expect(unitAmount(inputs, "sb")).toBe(100);
    expect(unitAmount(inputs, "bb")).toBe(200);
    expect(unitAmount(inputs, "bbante")).toBe(400);
    expect(unitAmount(EMPTY_INPUTS, "bbante")).toBeNull();
  });
});

describe("入力値の保存", () => {
  const inputs = { stack: "9,000", sb: "100", bb: "200", ante: false };
  const HOUR = 60 * 60 * 1000;
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    vi.useFakeTimers();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("6 時間未満なら復元し、過ぎたら破棄する", () => {
    const savedAt = Date.now();
    saveInputs(inputs, savedAt);
    vi.advanceTimersByTime(6 * HOUR - 1);
    expect(loadInputs()).toEqual({ inputs, savedAt });
    vi.advanceTimersByTime(1);
    expect(loadInputs()).toEqual({ inputs: EMPTY_INPUTS, savedAt: null });
    expect(store.size).toBe(0);
  });

  test.each(["{", "null", "1", '{"stack":"1"}'])(
    "壊れたデータ %j は無視する",
    (data) => {
      store.set("stack-calculator", data);
      expect(loadInputs().inputs).toEqual(EMPTY_INPUTS);
    },
  );
});
