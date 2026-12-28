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
  const n = parseFloat(value.replaceAll(",", ""));
  return Number.isNaN(n) ? null : n;
}

/** 数値として正確に扱える桁数に収める */
const MAX_INTEGER_DIGITS = 12;
const MAX_DECIMAL_DIGITS = 2;

/**
 * 数字と小数点以外を除き、カンマ区切りに整える。全角の数字と小数点は半角にする。
 * 入力の途中でも使えるよう、末尾の小数点は残す（例: "12."）
 */
export function formatNum(value: string): string {
  const [integer, decimal] = value
    .normalize("NFKC")
    .replaceAll("。", ".") // 日本語入力では「.」のキーで「。」が入る
    .replace(/[^\d.]/g, "")
    .split(".");
  if (!integer && decimal === undefined) return "";

  const grouped = (integer || "0")
    .replace(/^0+(?=\d)/, "")
    .slice(0, MAX_INTEGER_DIGITS)
    .replace(/\B(?=(\d{3})+$)/g, ",");
  return decimal === undefined
    ? grouped
    : `${grouped}.${decimal.slice(0, MAX_DECIMAL_DIGITS)}`;
}

/** スタックを diff だけ増減した値（0 未満にはしない） */
export function adjustStack(stack: string, diff: number): string {
  const next = Math.max(0, (parseNum(stack) ?? 0) + diff);
  // 0.1 + 0.2 のような計算誤差を除く
  return formatNum(String(Number(next.toFixed(MAX_DECIMAL_DIGITS))));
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

/** 未入力の項目名（画面の並び順） */
export function missingInputs(inputs: StackInputs): string[] {
  const fields = [
    ["スタック", inputs.stack],
    ["SB", inputs.sb],
    ["BB", inputs.bb],
  ];
  return fields.flatMap(([label, value]) =>
    parseNum(value) === null ? [label] : [],
  );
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
