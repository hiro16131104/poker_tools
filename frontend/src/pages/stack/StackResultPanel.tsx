import type { StackResult } from "./stack";

// M 値のゾーン（ゲージの左から順）
const ZONES = [
  {
    min: 0,
    bar: "bg-zone-danger",
    text: "text-zone-danger",
    name: "危機的な状況",
  },
  {
    min: 5,
    bar: "bg-zone-push",
    text: "text-zone-push",
    name: "プッシュ/フォールド圏内",
  },
  {
    min: 10,
    bar: "bg-zone-caution",
    text: "text-zone-caution",
    name: "アグレッシブなプレイを推奨",
  },
  {
    min: 20,
    bar: "bg-zone-safe",
    text: "text-zone-safe",
    name: "通常プレイ可",
  },
];

interface Props extends Pick<StackResult, "bbs" | "m"> {
  /** 未入力の項目 */
  missing: readonly string[];
}

/** BB 換算と M 値の表示（スマホでは画面上部に固定する） */
export function StackResultPanel({ bbs, m, missing }: Props) {
  const zone = m === null ? undefined : ZONES.findLast(({ min }) => m >= min);
  // 未入力がないのに M 値が出ないのは、BB が 0 のとき
  const guide = missing.length
    ? `未入力: ${missing.join("、")}`
    : "BBの値を確認してください";
  return (
    <section
      aria-label="計算結果"
      className="z-10 rounded-2xl bg-brand-800 p-4 text-white shadow-lg [@media(min-height:480px)]:sticky [@media(min-height:480px)]:top-2 md:!static md:col-start-2 md:shadow-none"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="min-w-0">
          <h2 className="text-sm text-brand-100">BB換算</h2>
          <p className="whitespace-nowrap font-bold leading-tight tabular-nums">
            <span className="text-3xl md:text-4xl">
              {bbs?.toFixed(1) ?? "---"}
            </span>{" "}
            <span className="text-sm font-medium text-brand-100">BB</span>
          </p>
        </div>
        <div className="min-w-0">
          <h2 className="text-sm text-brand-100">M値</h2>
          <p
            className={`text-3xl font-bold leading-tight tabular-nums md:text-4xl ${zone?.text ?? ""}`}
          >
            {m?.toFixed(1) ?? "---"}
          </p>
        </div>
      </div>
      {/* M 値ゲージ */}
      <div
        aria-hidden="true"
        className="mt-2 grid grid-cols-4 gap-1 text-xs tabular-nums text-brand-100"
      >
        {ZONES.map((z) => (
          <div key={z.min} className="group">
            <i
              className={`block h-2 group-first:rounded-l-full group-last:rounded-r-full ${z === zone ? z.bar : "bg-white/20"}`}
            />
            {z.min}
          </div>
        ))}
      </div>
      <p
        className={`mt-1 text-sm font-medium ${zone?.text ?? "text-brand-100"}`}
      >
        {zone?.name ?? guide}
      </p>
    </section>
  );
}
