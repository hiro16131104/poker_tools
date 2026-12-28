import { useRef, useState, type ChangeEvent } from "react";
import { RequiredBadge } from "../../components/RequiredBadge";
import { formatNum } from "./stack";

interface Props {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** 小数も入力する欄（スマホで小数点のあるキーボードを出す） */
  decimal?: boolean;
  /** 入力が必要な項目 */
  required?: boolean;
  /** 欄の下に表示する補足 */
  help?: string;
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
  decimal,
  required,
  help,
  error,
}: Props) {
  const helpId = help && `${id}-help`;
  const ref = useRef<HTMLInputElement>(null);

  // 日本語入力の変換中の文字列（変換中でなければ null）。
  // 途中で書き換えると入力が壊れるため、確定するまで整形しない
  const [composing, setComposing] = useState<string | null>(null);

  const commit = (el: HTMLInputElement) => {
    // カンマの増減でカーソルがずれないよう、末尾からの位置を保つ。
    // 整形後の値を先に入れておくと、React が値を書き直さずカーソルが動かない
    const fromEnd = el.value.length - (el.selectionStart ?? el.value.length);
    el.value = formatNum(el.value);
    const position = Math.max(0, el.value.length - fromEnd);
    el.setSelectionRange(position, position);
    setComposing(null);
    onChange(el.value);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if ((e.nativeEvent as InputEvent).isComposing)
      setComposing(e.currentTarget.value);
    else commit(e.currentTarget);
  };

  const clear = () => {
    onChange("");
    ref.current?.focus(); // 続けて入力できるようフォーカスを戻す
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
        {required && <RequiredBadge />}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          placeholder={placeholder}
          value={composing ?? value}
          onChange={handleChange}
          onCompositionEnd={(e) => commit(e.currentTarget)}
          aria-required={required}
          aria-describedby={
            [helpId, error?.id].filter(Boolean).join(" ") || undefined
          }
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
      {help && (
        <p id={helpId} className="mt-1 text-xs text-muted">
          {help}
        </p>
      )}
    </div>
  );
}
