import type { ReactNode } from "react";
import { Link } from "react-router";
import { usePageMeta } from "../components/usePageMeta";

interface ToolCardProps {
  to: string;
  title: string;
  description: string;
  /** カード上部の図 */
  children: ReactNode;
}

function ToolCard({ to, title, description, children }: ToolCardProps) {
  return (
    <Link
      to={to}
      className="group overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand-600"
    >
      {children}
      <div className="p-4">
        <h2 className="text-lg font-bold group-hover:text-brand-600">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </Link>
  );
}

export function Home() {
  usePageMeta(
    "ポカツール｜ポーカー計算ツール",
    "ポーカープレイヤーのための便利ツール集。BB換算・M値計算など、テーブルでの戦略的判断をサポートするツールを無料で提供しています。",
  );
  return (
    <>
      <h1 className="mb-3 text-xl font-bold md:text-2xl">ツール一覧</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <ToolCard
          to="/stack-calculator"
          title="スタック計算機"
          description="スタックとブラインドから、BB換算とM値をその場で計算します。"
        >
          {/* M 値ゲージの図 */}
          <div
            aria-hidden="true"
            className="flex h-32 items-center justify-center gap-1.5 bg-brand-800 px-8 md:h-44"
          >
            <span className="h-4 flex-1 rounded-l-full bg-zone-danger" />
            <span className="h-7 flex-1 bg-zone-push" />
            <span className="h-11 flex-1 bg-zone-caution" />
            <span className="h-16 flex-1 rounded-r-lg bg-zone-safe" />
          </div>
        </ToolCard>
        <ToolCard
          to="/equity-calculator"
          title="エクイティ計算機"
          description="自分のハンドと相手のレンジから、エクイティ・勝率・チョップ率を計算します。"
        >
          {/* ハンドの図 */}
          <div
            aria-hidden="true"
            className="flex h-32 items-center justify-center gap-2 bg-brand-800 md:h-44"
          >
            <span className="flex h-20 w-14 -rotate-6 flex-col items-center justify-center rounded-lg bg-white text-2xl font-bold leading-none text-gray-900">
              A<span>♠</span>
            </span>
            <span className="flex h-20 w-14 rotate-6 flex-col items-center justify-center rounded-lg bg-white text-2xl font-bold leading-none text-red-600">
              K<span>♥</span>
            </span>
          </div>
        </ToolCard>
      </div>
    </>
  );
}
