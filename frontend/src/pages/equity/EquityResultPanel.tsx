import type { EquityResult } from "../../equity/calculator";
import { percentText, precisionText, TRIALS_TEXT } from "./resultText";

/** 直近の計算の結果。inputKey は計算したときの入力を表す */
export type Outcome =
  | { inputKey: string; result: EquityResult }
  | { inputKey: string; error: string };

interface Props {
  outcome: Outcome | null;
  /** 現在の入力 */
  inputKey: string;
  /** 未入力の項目 */
  missing: readonly string[];
  calculating: boolean;
  onCalculate: () => void;
  /** 保存用の画像を開く */
  onSaveImage: (result: EquityResult) => void;
}

/** 計算結果と計算ボタン（スマホでは画面下部に固定し、PC でも画面外に出ないよう追従させる） */
export function EquityResultPanel({
  outcome,
  inputKey,
  missing,
  calculating,
  onCalculate,
  onSaveImage,
}: Props) {
  const isCurrent = outcome?.inputKey === inputKey;
  const result = outcome && "result" in outcome ? outcome.result : null;
  const error =
    outcome && "error" in outcome && isCurrent ? outcome.error : null;

  let status = "";
  if (calculating) status = `${TRIALS_TEXT}のシミュレーションを実行しています`;
  else if (missing.length) status = `未入力: ${missing.join("、")}`;
  else if (error) status = error;
  else if (result && isCurrent) status = precisionText(result.equity);
  else if (result) status = "入力が変わりました。もう一度計算してください";

  return (
    <section
      aria-label="計算結果"
      className="result-bar fixed inset-x-0 bottom-0 z-20 rounded-t-2xl bg-brand-800 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-3 text-white md:sticky md:bottom-4 md:rounded-2xl md:p-4"
    >
      <div className="flex items-center justify-between gap-3 md:block">
        {/* 入力を変えた後の古い結果は薄く表示する */}
        <div
          className={`flex min-w-0 items-end gap-3 transition-opacity md:mb-4 md:justify-between ${result && !isCurrent ? "opacity-50" : ""}`}
        >
          <div>
            <p className="text-xs text-brand-100">エクイティ</p>
            <p className="text-3xl font-bold leading-none tabular-nums md:mt-1 md:text-4xl lg:text-5xl">
              {percentText(result?.equity)}
            </p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-1.5 whitespace-nowrap text-xs leading-snug tabular-nums md:gap-x-3 md:text-sm">
            <dt className="text-brand-100">勝率</dt>
            <dd className="text-right font-bold">
              {percentText(result?.winRate)}
            </dd>
            <dt className="text-brand-100">
              <span className="md:hidden">分け</span>
              <span className="hidden md:inline">チョップ率</span>
            </dt>
            <dd className="text-right font-bold">
              {percentText(result?.chopRate)}
            </dd>
          </dl>
        </div>
        <button
          type="button"
          className="h-12 shrink-0 whitespace-nowrap rounded-xl bg-white px-4 font-bold max-[359px]:px-3 max-[359px]:text-sm text-brand-800 transition-colors hover:bg-brand-100 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-brand-200 md:w-full"
          disabled={calculating || missing.length > 0}
          onClick={onCalculate}
        >
          {calculating ? "計算中…" : "計算する"}
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 md:block">
        <p
          role="status"
          className={`min-h-[1.25rem] min-w-0 text-xs leading-5 ${error && !calculating ? "text-zone-danger" : "text-brand-100"}`}
        >
          {status}
        </p>
        {/* 条件と結果が食い違わないよう、現在の入力の結果があるときだけ表示する */}
        {result && isCurrent && !calculating && (
          <button
            type="button"
            className="h-11 shrink-0 whitespace-nowrap rounded-xl border border-brand-200 px-3 text-sm font-bold transition-colors hover:bg-white/15 md:mt-2 md:w-full"
            onClick={() => onSaveImage(result)}
          >
            画像を保存
          </button>
        )}
      </div>
    </section>
  );
}
