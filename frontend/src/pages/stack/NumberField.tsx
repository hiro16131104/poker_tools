import { useRef, type ChangeEvent } from "react";
import { formatNum } from "./stack";

interface Props {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** 入力エラーの説明文（エラーになり得る欄だけ指定する） */
  error?: { id: string; active: boolean };
}

/** カンマ区切りで表示する数値入力欄（クリアボタン付き） */
export function NumberField({
  id,
  label,
  placeholder,
  value,
  onChange,
  error,
}: Props) {
  const ref = useRef<HTMLInputElement>(null);

  const handleChange = ({
    currentTarget: el,
  }: ChangeEvent<HTMLInputElement>) => {
    // カンマの増減でカーソルがずれないよう、末尾からの位置を保つ。
    // 整形後の値を先に入れておくと、React が値を書き直さずカーソルが動かない
    const fromEnd = el.value.length - (el.selectionStart ?? el.value.length);
    el.value = formatNum(el.value);
    const position = Math.max(0, el.value.length - fromEnd);
    el.setSelectionRange(position, position);
    onChange(el.value);
  };

  const clear = () => {
    onChange("");
    ref.current?.focus(); // 続けて入力できるようフォーカスを戻す
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={handleChange}
          aria-describedby={error?.id}
          aria-invalid={error?.active}
          className="h-12 w-full rounded-lg border border-gray-400 bg-white pl-3 pr-11 text-right text-lg font-medium tabular-nums placeholder:font-normal placeholder:text-gray-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
        <button
          type="button"
          aria-label={`${label}をクリア`}
          onClick={clear}
          className="absolute inset-y-0 right-0 w-11 rounded-lg text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
