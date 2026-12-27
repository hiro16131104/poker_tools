import { useRef, type PointerEvent } from "react";
import { RANGE_KEYS, rangeKeyType, rangeSummary, type Range } from "./ranges";

interface Props {
  opponent: number;
  range: Range;
  onSelect: (key: string, selected: boolean) => void;
  onClear: () => void;
  /** シートを閉じる（スマホのみ） */
  onClose: () => void;
}

/** 13×13 のレンジ表。なぞってまとめて選択・解除できる */
export function RangeEditor({
  opponent,
  range,
  onSelect,
  onClear,
  onClose,
}: Props) {
  // なぞっている間の動作（選択 / 解除）。なぞっていなければ null
  const dragMode = useRef<"select" | "deselect" | null>(null);

  const keyAt = (e: PointerEvent) =>
    document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".range-cell")?.dataset.key;

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    // 2 本目以降の指と、マウスの左ボタン以外は無視する
    if (!e.isPrimary || e.button !== 0) return;
    const key = keyAt(e);
    if (!key) return;
    // 表の外で指を離しても終了を検知できるようにする
    e.currentTarget.setPointerCapture(e.pointerId);
    // 最初に触れたセルの状態で、選択と解除のどちらにするかを決める
    dragMode.current = range.has(key) ? "deselect" : "select";
    onSelect(key, dragMode.current === "select");
  };

  const drag = (e: PointerEvent) => {
    if (!dragMode.current || !e.isPrimary) return;
    const key = keyAt(e);
    if (key) onSelect(key, dragMode.current === "select");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 id="range-title" className="font-bold">
          相手{opponent}のレンジ
        </h2>
        <div className="flex items-center">
          <button type="button" className="btn-quiet" onClick={onClear}>
            クリア
          </button>
          <button
            type="button"
            className="btn-quiet w-11 md:hidden"
            aria-label="閉じる"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>
      <p className="mb-2 text-sm tabular-nums text-muted" aria-live="polite">
        選択中 {rangeSummary(range)}
      </p>
      <div
        className="range-grid"
        onPointerDown={startDrag}
        onPointerMove={drag}
        onLostPointerCapture={() => {
          dragMode.current = null;
        }}
      >
        {RANGE_KEYS.map((key) => (
          <div
            key={key}
            data-key={key}
            className={`range-cell ${rangeKeyType(key)} ${range.has(key) ? "selected" : ""}`}
          >
            {key}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        なぞるとまとめて選択・解除できます。右上がスーテッド（s）、左下がオフスート（o）です。
      </p>
      <button
        type="button"
        className="btn-primary mt-3 w-full md:hidden"
        onClick={onClose}
      >
        完了
      </button>
    </>
  );
}
