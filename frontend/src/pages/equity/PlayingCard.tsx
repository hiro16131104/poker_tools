/** カードのランクとスートの表示 */

export const SUITS = {
  s: { symbol: "♠", className: "spade" },
  h: { symbol: "♥", className: "heart" },
  d: { symbol: "♦", className: "diamond" },
  c: { symbol: "♣", className: "club" },
};

export function suitOf(card: string) {
  return SUITS[card[1] as keyof typeof SUITS];
}

/** 読み上げ用の名前（例: "A♠"） */
export function cardName(card: string): string {
  return card[0] + suitOf(card).symbol;
}

export function CardFace({ card }: { card: string }) {
  return (
    <>
      <span>{card[0]}</span>
      <span>{suitOf(card).symbol}</span>
    </>
  );
}
