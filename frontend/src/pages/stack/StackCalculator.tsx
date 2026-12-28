import { usePageMeta } from "../../components/usePageMeta";
import { AdjustRow } from "./AdjustRow";
import { NumberField } from "./NumberField";
import {
  adjustStack,
  calculateStack,
  missingInputs,
  unitAmount,
} from "./stack";
import { StackResultPanel } from "./StackResultPanel";
import { useStackInputs } from "./useStackInputs";

export function StackCalculator() {
  usePageMeta(
    "スタック計算機｜ポカツール",
    "ポーカーのスタックをBB換算・M値に即時計算。SB・BB・アンティを入力するだけで戦略的なスタック管理が可能なオンラインツールです。",
  );
  const [inputs, update] = useStackInputs();
  const { bbs, m, bbInvalid } = calculateStack(inputs);

  const adjust = (diff: number) =>
    update({ stack: adjustStack(inputs.stack, diff) });

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-1 flex items-center justify-between md:mb-2">
        <h1 className="text-xl font-bold md:text-2xl">スタック計算機</h1>
        <button
          type="button"
          className="btn-quiet -mr-3"
          onClick={() => update({ stack: "", sb: "", bb: "" })}
        >
          全リセット
        </button>
      </div>

      {/* スマホ: 結果を上部に固定した 1 カラム / PC: 左に入力、右に結果と調整 */}
      <div className="space-y-3 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start md:gap-4 md:space-y-0">
        <StackResultPanel bbs={bbs} m={m} missing={missingInputs(inputs)} />

        <section
          aria-label="入力"
          className="panel space-y-3 md:col-start-1 md:row-span-2 md:row-start-1"
        >
          <NumberField
            id="stack"
            decimal
            label="スタック"
            required
            placeholder="例: 10,000"
            value={inputs.stack}
            onChange={(stack) => update({ stack })}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="sb"
              decimal
              label="SB"
              required
              placeholder="例: 100"
              value={inputs.sb}
              onChange={(sb) => update({ sb })}
            />
            <NumberField
              id="bb"
              decimal
              label="BB"
              required
              placeholder="例: 200"
              value={inputs.bb}
              onChange={(bb) => update({ bb })}
              error={{ id: "bb-error", active: bbInvalid }}
            />
          </div>
          <p
            id="bb-error"
            role="alert"
            className={`text-sm text-red-700 ${bbInvalid ? "" : "hidden"}`}
          >
            BBは0より大きい値にしてください。
          </p>
          <label className="flex min-h-[44px] cursor-pointer select-none items-center gap-3">
            <input
              type="checkbox"
              className="h-5 w-5 accent-brand-700"
              checked={inputs.ante}
              onChange={(e) => update({ ante: e.target.checked })}
            />
            <span className="text-sm font-medium">
              アンティあり（BBと同額）
            </span>
          </label>
        </section>

        <section className="panel space-y-2 md:col-start-2">
          <h2 className="text-sm font-bold">スタック調整</h2>
          <AdjustRow
            label="SB"
            amount={unitAmount(inputs, "sb")}
            onAdjust={adjust}
          />
          <AdjustRow
            label="BB"
            amount={unitAmount(inputs, "bb")}
            onAdjust={adjust}
          />
          {inputs.ante && (
            <AdjustRow
              label="BB+アンティ"
              amount={unitAmount(inputs, "bbante")}
              onAdjust={adjust}
            />
          )}
        </section>
      </div>
    </div>
  );
}
