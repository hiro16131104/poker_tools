import { RequiredBadge } from "../../components/RequiredBadge";
import { RANGE_KEYS, rangeSummary, type Range } from "./ranges";

interface Props {
  /** 相手ごとのレンジ（要素数 = 人数） */
  ranges: readonly Range[];
  /** レンジ表に表示中の相手（0 始まり） */
  active: number;
  onCountChange: (count: number) => void;
  onEdit: (index: number) => void;
}

/** 相手の人数と、レンジの一覧 */
export function OpponentList({ ranges, active, onCountChange, onEdit }: Props) {
  return (
    <section className="panel">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">
          相手
          <RequiredBadge />
        </h2>
        <div
          role="group"
          aria-label="相手の人数"
          className="flex rounded-xl bg-ground p-0.5"
        >
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === ranges.length}
              onClick={() => onCountChange(n)}
              className="h-11 w-14 rounded-[10px] text-sm font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-brand-700 aria-pressed:text-white"
            >
              {n}人
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {ranges.map((range, i) => (
          <button
            key={i}
            type="button"
            className="opp-row"
            aria-current={i === active}
            onClick={() => onEdit(i)}
          >
            {/* レンジの縮小図 */}
            <span className="range-thumb" aria-hidden="true">
              {RANGE_KEYS.map((key) => (
                <i key={key} className={range.has(key) ? "selected" : ""} />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">相手{i + 1}</span>
              <span className="block whitespace-nowrap text-sm tabular-nums text-muted">
                {range.size ? rangeSummary(range) : "未設定"}
              </span>
            </span>
            <span className="shrink-0 text-sm font-medium text-brand-600">
              編集
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
