import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  adjustStack,
  calculateStack,
  EMPTY_INPUTS,
  formatNum,
  missingInputs,
  parseNum,
  unitAmount,
} from "../src/pages/stack/stack";
import { loadInputs, saveInputs } from "../src/pages/stack/storage";

test("未入力の項目だけを画面の順に返す", () => {
  expect(missingInputs(EMPTY_INPUTS)).toEqual(["スタック", "SB", "BB"]);
  expect(missingInputs({ ...EMPTY_INPUTS, stack: "1,000", bb: "0" })).toEqual([
    "SB",
  ]);
});

test.each([
  ["", "", null],
  ["12000", "12,000", 12000],
  ["1,2345", "12,345", 12345],
  ["007a", "7", 7],
  ["0", "0", 0],
  ["12.5", "12.5", 12.5],
  ["1234.", "1,234.", 1234],
  [".5", "0.5", 0.5],
  ["1.239", "1.23", 1.23],
  ["１２３", "123", 123],
  ["１２。５", "12.5", 12.5],
  ["あ", "", null],
])("入力 %j は %j と表示し、%j と読む", (input, formatted, value) => {
  expect(formatNum(input)).toBe(formatted);
  expect(parseNum(formatted)).toBe(value);
});

test.each([
  ["10,000", -200, "9,800"],
  ["0.1", 0.2, "0.3"],
  ["100", -200, "0"],
  ["", 200, "200"],
])("スタック %j を %f 増減すると %j", (stack, diff, expected) => {
  expect(adjustStack(stack, diff)).toBe(expected);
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
    saveInputs(inputs);
    vi.advanceTimersByTime(6 * HOUR - 1);
    expect(loadInputs()).toEqual(inputs);
    vi.advanceTimersByTime(1);
    expect(loadInputs()).toEqual(EMPTY_INPUTS);
    expect(store.size).toBe(0);
  });

  test.each(["{", "null", "1", '{"stack":"1"}'])(
    "壊れたデータ %j は無視する",
    (data) => {
      store.set("stack-calculator", data);
      expect(loadInputs()).toEqual(EMPTY_INPUTS);
    },
  );
});
