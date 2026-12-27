import { CardFace, cardName, suitOf } from "./PlayingCard";

interface Props {
  label: string;
  count: number;
  cards: readonly string[];
  onOpen: () => void;
}

/** 選んだカードの表示欄。押すとカード選択を開く */
export function CardSlots({ label, count, cards, onOpen }: Props) {
  return (
    <div className="card-row">
      {Array.from({ length: count }, (_, i) => {
        const card: string | undefined = cards[i];
        return (
          <button
            key={i}
            type="button"
            className={`card-slot ${card ? `filled ${suitOf(card).className}` : ""}`}
            aria-label={`${label}${i + 1}枚目: ${card ? cardName(card) : "未選択"}`}
            onClick={onOpen}
          >
            {card ? <CardFace card={card} /> : "+"}
          </button>
        );
      })}
    </div>
  );
}
