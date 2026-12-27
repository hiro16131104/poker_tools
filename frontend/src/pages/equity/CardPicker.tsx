import { useState } from "react";
import { CardFace, cardName, SUITS, suitOf } from "./PlayingCard";

export type CardTarget = "hero" | "board";

const RANKS = [..."AKQJT98765432"];

const SETTINGS = {
  hero: {
    title: "あなたのハンド",
    max: 2,
    counts: [0, 2],
    guide: "2枚選んでください",
  },
  board: {
    title: "ボード",
    max: 5,
    counts: [0, 3, 4, 5],
    guide: "3〜5枚選んでください",
  },
};

interface Props {
  target: CardTarget;
  /** 開いた時点で選択済みのカード */
  initial: readonly string[];
  /** ほかの欄で使用中のカード（選べない） */
  used: readonly string[];
  onConfirm: (cards: readonly string[]) => void;
  onClose: () => void;
}

/** カード選択シートの中身。「決定」を押すまで選択は反映しない */
export function CardPicker({
  target,
  initial,
  used,
  onConfirm,
  onClose,
}: Props) {
  const { title, max, counts, guide } = SETTINGS[target];
  const [picked, setPicked] = useState(initial);

  const toggle = (card: string) =>
    setPicked((prev) =>
      prev.includes(card) ? prev.filter((c) => c !== card) : [...prev, card],
    );

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 id="picker-title" className="font-bold">
          {title}
        </h2>
        <div className="flex items-center">
          <button
            type="button"
            className="btn-quiet"
            onClick={() => setPicked([])}
          >
            クリア
          </button>
          <button
            type="button"
            className="btn-quiet w-11"
            aria-label="閉じる"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>
      <p role="status" className="mb-2 text-sm text-muted">
        {guide}（選択中 {picked.length}枚）
      </p>
      <div className="space-y-2">
        {Object.keys(SUITS).map((suit) => (
          <div key={suit} className="suit-group">
            {RANKS.map((rank) => {
              const card = rank + suit;
              const selected = picked.includes(card);
              return (
                <button
                  key={card}
                  type="button"
                  className={`card-btn ${suitOf(card).className} ${selected ? "selected" : ""}`}
                  aria-label={cardName(card)}
                  aria-pressed={selected}
                  // 使用中のカードと、上限に達した後の未選択カードは選べない
                  disabled={
                    used.includes(card) || (picked.length >= max && !selected)
                  }
                  onClick={() => toggle(card)}
                >
                  <CardFace card={card} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn-primary mt-3 w-full"
        disabled={!counts.includes(picked.length)}
        onClick={() => onConfirm(picked)}
      >
        決定
      </button>
    </>
  );
}
