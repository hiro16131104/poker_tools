/** スタック計算機の計算と、入力値の整形。 */

/** 画面の入力値。数値はカンマ区切りの文字列（未入力は空文字） */
export interface StackInputs {
  stack: string;
  sb: string;
  bb: string;
  ante: boolean;
}

export const EMPTY_INPUTS: StackInputs = {
  stack: "",
  sb: "",
  bb: "",
  ante: true,
};

/** カンマ区切りの文字列を数値にする。未入力なら null */
export function parseNum(value: string): number | null {
  const n = parseInt(value.replaceAll(",", ""), 10);
  return Number.isNaN(n) ? null : n;
}

/** 数字以外を除き、カンマ区切りに整える。 */
export function formatNum(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits && parseInt(digits, 10).toLocaleString("ja-JP");
}

export interface StackResult {
  /** BB 換算（計算できなければ null） */
  bbs: number | null;
  /** M 値（計算できなければ null） */
  m: number | null;
  /** BB に 0 が入力されている */
  bbInvalid: boolean;
}

export function calculateStack(inputs: StackInputs): StackResult {
  const stack = parseNum(inputs.stack);
  const sb = parseNum(inputs.sb);
  const bb = parseNum(inputs.bb);
  const bbInvalid = bb === 0;
  if (stack === null || !bb) return { bbs: null, m: null, bbInvalid };

  const ante = inputs.ante ? bb : 0; // アンティは BB と同額
  return {
    bbs: stack / bb,
    m: sb === null ? null : stack / (sb + bb + ante),
    bbInvalid,
  };
}

/** スタック調整の単位 */
export type AdjustUnit = "sb" | "bb" | "bbante";

/** 調整 1 回分の額。未入力なら null */
export function unitAmount(
  inputs: StackInputs,
  unit: AdjustUnit,
): number | null {
  if (unit === "sb") return parseNum(inputs.sb);
  const bb = parseNum(inputs.bb);
  return unit === "bbante" && bb !== null ? bb * 2 : bb;
}
