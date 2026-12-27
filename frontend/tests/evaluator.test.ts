import { describe, expect, test } from "vitest";
import { cardToId } from "../src/equity/cards";
import { evaluate7 } from "../src/equity/evaluator";

const score = (hand: string) =>
  evaluate7(Uint8Array.from(hand.split(" "), cardToId));

describe("役の種別", () => {
  test.each([
    ["ハイカード", 0, "As Kd Qh Jc 9s 7d 2c"],
    ["ワンペア", 1, "As Ah Kd Qh Jc 9s 7d"],
    ["ツーペア", 2, "As Ah Kd Kh Qh Jc 9s"],
    ["ペアが 3 組", 2, "As Ah Ks Kh Qs Qh Jc"],
    ["スリーカード", 3, "As Ah Ad Kd Qh Jc 9s"],
    ["ストレート", 4, "As Kd Qh Jc Ts 9d 2c"],
    ["5 ハイのストレート", 4, "Ah 2d 3c 4s 5h Kd Qc"],
    ["フラッシュ", 5, "As Ks Qs Js 9s 7d 2c"],
    ["フルハウス", 6, "As Ah Ad Ks Kh Qd Jc"],
    ["スリーカードが 2 組", 6, "As Ah Ad Ks Kh Kd Jc"],
    ["フォーカード", 7, "As Ah Ad Ac Ks Qd Jc"],
    ["ストレートフラッシュ", 8, "9h 8h 7h 6h 5h As 2d"],
    ["5 ハイのストレートフラッシュ", 8, "Ac 2c 3c 4c 5c Kd Qh"],
  ])("%s", (_name, category, hand) => expect(score(hand) >> 20).toBe(category));
});

describe("同じ役どうしの強弱", () => {
  test.each([
    ["ストレートの高さ", "As Kd Qh Jc Ts 9d 2c", "Kh Qd Jc Ts 9s 2d 3c"],
    ["6 ハイは 5 ハイより強い", "2h 3d 4c 5s 6h Kd Qc", "Ah 2d 3c 4s 5h Kd Qc"],
    ["ペアの高さ", "As Ah Kd Qh Jc 9s 7d", "Ks Kh Ad Qh Jc 9s 7d"],
    ["フラッシュの高さ", "As Ks Qs Js 9s 7d 2c", "Ks Qs Js 9s 7s Ad 2c"],
    [
      "フォーカードのキッカーはペアより高いカード",
      "2s 2h 2d 2c 3s 3h Ad",
      "2s 2h 2d 2c 3s 3h Kd",
    ],
    [
      "ペアが 3 組のキッカーは最も高いカード",
      "9s 9h 8s 8h 7s 7h Ad",
      "9s 9h 8s 8h 7s 7h Kd",
    ],
  ])("%s", (_name, stronger, weaker) =>
    expect(score(stronger)).toBeGreaterThan(score(weaker)),
  );

  test("6 枚目以降のカードは強さに影響しない", () => {
    expect(score("As Ks Qs Js 9s 2s 7d")).toBe(score("As Ks Qs Js 9s 3d 4c"));
    expect(score("9s 9h 8s 8h 7s 7h 2d")).toBe(score("9s 9h 8s 8h 7s 3h 2d"));
  });
});
