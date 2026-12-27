/** 入力値の保存と復元（端末内のみ。外部には送らない）。 */

import { EMPTY_INPUTS, formatNum, type StackInputs } from "./stack";

const STORAGE_KEY = "stack-calculator";
const EXPIRE_MS = 6 * 60 * 60 * 1000; // 最後の操作から 6 時間で破棄する

function isExpired(savedAt: number): boolean {
  // savedAt が数値でない壊れたデータも期限切れとして扱う
  return !(Date.now() - savedAt < EXPIRE_MS);
}

export function saveInputs(inputs: StackInputs): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...inputs, savedAt: Date.now() }),
    );
  } catch {
    // 保存できない環境（ストレージ無効など）では、保存せずに計算だけ続ける
  }
}

export function loadInputs(): StackInputs {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved) return EMPTY_INPUTS;
    if (isExpired(saved.savedAt)) {
      localStorage.removeItem(STORAGE_KEY);
      return EMPTY_INPUTS;
    }
    return {
      stack: formatNum(String(saved.stack ?? "")),
      sb: formatNum(String(saved.sb ?? "")),
      bb: formatNum(String(saved.bb ?? "")),
      ante: saved.ante !== false,
    };
  } catch {
    // 読み込めない、または壊れたデータは無視して初期状態で始める
    return EMPTY_INPUTS;
  }
}
