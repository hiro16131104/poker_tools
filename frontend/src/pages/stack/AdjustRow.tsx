interface Props {
  label: string;
  /** 1 回の増減額。決まらない間（null か 0）は押せなくする */
  amount: number | null;
  onAdjust: (diff: number) => void;
}

/** スタック調整の 1 行（− / 単位と額 / ＋） */
export function AdjustRow({ label, amount, onAdjust }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] items-center gap-2">
      <button
        type="button"
        aria-label={`スタックから${label}を引く`}
        disabled={!amount}
        onClick={() => amount && onAdjust(-amount)}
        className="h-12 rounded-xl border border-gray-400 bg-white text-2xl font-medium leading-none transition-colors hover:bg-gray-100 active:bg-gray-200 disabled:cursor-not-allowed disabled:border-line disabled:text-gray-400 disabled:hover:bg-white"
      >
        −
      </button>
      <p className="text-center leading-tight">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block font-bold tabular-nums">
          {amount ? amount.toLocaleString("ja-JP") : "–"}
        </span>
      </p>
      <button
        type="button"
        aria-label={`スタックに${label}を足す`}
        disabled={!amount}
        onClick={() => amount && onAdjust(amount)}
        className="h-12 rounded-xl bg-brand-700 text-2xl font-medium leading-none text-white transition-colors hover:bg-brand-600 active:bg-brand-800 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
      >
        +
      </button>
    </div>
  );
}
