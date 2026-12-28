import { useRef, type PointerEvent } from "react";
import { RANGE_KEYS, rangeKeyType, rangeSummary, type Range } from "./ranges";

/** なぞった経路を調べる間隔（px）。最も小さいマスの半分より短くする */
const DRAG_STEP = 8;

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

  // 直前のポインターの位置
  const last = useRef({ x: 0, y: 0 });

  const keyAt = (x: number, y: number) =>
    document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>(".range-cell")?.dataset.key;

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    // 2 本目以降の指と、マウスの左ボタン以外は無視する
    if (!e.isPrimary || e.button !== 0) return;
    const key = keyAt(e.clientX, e.clientY);
    if (!key) return;
    // 表の外で指を離しても終了を検知できるようにする
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
    // 最初に触れたセルの状態で、選択と解除のどちらにするかを決める
    dragMode.current = range.has(key) ? "deselect" : "select";
    onSelect(key, dragMode.current === "select");
  };

  const drag = (e: PointerEvent) => {
    if (!dragMode.current || !e.isPrimary) return;
    // 速くなぞると通知の間隔が空くため、直前の位置からの経路上のマスも対象にする
    const { x, y } = last.current;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / DRAG_STEP));
    const keys = new Set<string>();
    for (let i = 1; i <= steps; i++) {
      const key = keyAt(x + (dx * i) / steps, y + (dy * i) / steps);
      if (key) keys.add(key);
    }
    last.current = { x: e.clientX, y: e.clientY };
    for (const key of keys) onSelect(key, dragMode.current === "select");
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
