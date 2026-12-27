/** 入力値の保存と復元（端末内のみ。外部には送らない）。 */

import { EMPTY_INPUTS, formatNum, type StackInputs } from "./stack";

const STORAGE_KEY = "stack-calculator";
const EXPIRE_MS = 6 * 60 * 60 * 1000; // 最後の操作から 6 時間で破棄する

export interface SavedInputs {
  inputs: StackInputs;
  /** 最後に操作した時刻（未操作なら null） */
  savedAt: number | null;
}

export function isExpired(savedAt: number): boolean {
  // savedAt が数値でない壊れたデータも期限切れとして扱う
  return !(Date.now() - savedAt < EXPIRE_MS);
}

export function saveInputs(inputs: StackInputs, savedAt: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...inputs, savedAt }));
  } catch {
    // 保存できない環境（ストレージ無効など）では、保存せずに計算だけ続ける
  }
}

export function loadInputs(): SavedInputs {
  const initial = { inputs: EMPTY_INPUTS, savedAt: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved) return initial;
    if (isExpired(saved.savedAt)) {
      localStorage.removeItem(STORAGE_KEY);
      return initial;
    }
    return {
      inputs: {
        stack: formatNum(String(saved.stack ?? "")),
        sb: formatNum(String(saved.sb ?? "")),
        bb: formatNum(String(saved.bb ?? "")),
        ante: saved.ante !== false,
      },
      savedAt: saved.savedAt,
    };
  } catch {
    // 読み込めない、または壊れたデータは無視して初期状態で始める
    return initial;
  }
}
