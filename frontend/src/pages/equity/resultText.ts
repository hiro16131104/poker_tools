import { TRIALS } from "../../equity/calculator";

/** 計算結果の表示用の文言（画面と保存用の画像で共通） */

export const TRIALS_TEXT = `${TRIALS / 10_000}万回`;

export function percentText(value?: number): string {
  return value === undefined ? "--.-%" : `${value.toFixed(1)}%`;
}

/** 試行回数と、エクイティの 95% 信頼区間の誤差幅（±1.96 * sqrt(p*(1-p)/N)） */
export function precisionText(equity: number): string {
  const p = equity / 100;
  const margin = 1.96 * Math.sqrt((p * (1 - p)) / TRIALS) * 100;
  return `${TRIALS_TEXT}の試行による近似値（誤差の目安 ±${margin.toFixed(2)}%）`;
}
