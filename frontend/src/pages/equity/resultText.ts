import { TRIALS, type EquityResult } from "../../equity/calculator";

/** 計算結果の表示用の文言（画面と保存用の画像で共通） */

export function percentText(value?: number): string {
  return value === undefined ? "--.-%" : `${value.toFixed(1)}%`;
}

/** 計算方法と、近似値ならエクイティの 95% 信頼区間の誤差幅（±1.96 * sqrt(p*(1-p)/N)） */
export function precisionText({ equity, exact }: EquityResult): string {
  if (exact) return "全通りを計算した正確な値";
  const p = equity / 100;
  const margin = 1.96 * Math.sqrt((p * (1 - p)) / TRIALS) * 100;
  return `${TRIALS / 10_000}万回の試行による近似値（誤差の目安 ±${margin.toFixed(2)}%）`;
}
