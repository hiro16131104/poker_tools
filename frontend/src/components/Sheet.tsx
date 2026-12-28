import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  /** 見出しの要素 ID */
  labelledBy: string;
  children: ReactNode;
}

/** 画面に重ねて表示するシート（スマホ: 下から / 広い画面: 中央） */
export function Sheet({ open, onClose, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // close() で閉じると、開く前にフォーカスしていた要素へフォーカスが戻る
  useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // 背景（dialog 要素の矩形の外側）を押し始めたか
  const pressedBackdrop = useRef(false);

  const isBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target !== e.currentTarget) return false;
    const r = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  // 押した時点で閉じると、続く click が背後のリンクやボタンに届くため、click で閉じる。
  // シートの中から外へなぞったときに閉じないよう、押し始めの位置も確認する
  const closeOnBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (pressedBackdrop.current && isBackdrop(e)) onClose();
    pressedBackdrop.current = false;
  };

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedBackdrop.current = isBackdrop(e);
      }}
      onClick={closeOnBackdrop}
    >
      {open && children}
    </dialog>
  );
}
