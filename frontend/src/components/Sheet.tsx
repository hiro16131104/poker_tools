import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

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

  // 背景（dialog 要素の矩形の外側）を押したら閉じる
  const closeOnBackdrop = (e: PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const inside =
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom;
    if (inside) return;
    e.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onPointerDown={closeOnBackdrop}
    >
      {open && children}
    </dialog>
  );
}
