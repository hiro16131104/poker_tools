import type { EquityInput, EquityResult } from "../../equity/calculator";
import { suitOf } from "./PlayingCard";
import { RANGE_KEYS, rangeKeyType, rangeSummary } from "./ranges";
import { percentText, precisionText } from "./resultText";

/** 計算条件と結果を 1 枚の縦長の画像にまとめる */

export interface ImageSource {
  input: EquityInput;
  result: EquityResult;
}

export interface ResultImage {
  /** 共有用のファイル */
  file: File;
  /** 表示・ダウンロード用。CSP で許可している data: 形式にする */
  url: string;
  width: number;
  height: number;
}

// 寸法（px）
const WIDTH = 1080;
const MARGIN = 40;
const CONTENT = WIDTH - MARGIN * 2;
const RESULT_HEIGHT = 340;
const CARDS_HEIGHT = 260;
const CARD = { width: 108, height: 150, gap: 12 };
const BOARD_X = 360;
const RANGE_HEADING = 64;
const CELL = { width: CONTENT / 13, height: 50, gap: 4 };
const RANGE_HEIGHT = RANGE_HEADING + CELL.height * 13 + 36;
const FOOTER_HEIGHT = 64;

// 配色（tailwind.config.js・equity.css と同じ値）
const COLORS = {
  brand100: "#e6dcf6",
  brand700: "#53299c",
  brand800: "#3d1d75",
  ground: "#f5f3f8",
  ink: "#1d1729",
  muted: "#5f586e",
  cardBorder: "#928aa3",
};
const SUIT_COLORS: Record<string, string> = {
  s: "#111827",
  h: "#dc2626",
  d: "#2563eb",
  c: "#15803d",
};
const CELL_COLORS = { pair: "#f5e3b5", suited: "#e6dcf6", offsuit: "#f0edf4" };

const font = (size: number, weight = 700) =>
  `${weight} ${size}px "Noto Sans JP", sans-serif`;

/** Web フォントを読み込む。失敗・遅延時は端末のフォントで描画する */
async function loadFonts(): Promise<void> {
  // 日本語フォントは文字ごとに分割配信されるため、使う文字を渡す
  const text =
    "エクイティ計算結果勝率チョップ万回の試行による近似値（誤差目安±）あなたハンドボードなし相手レンジコンボ・ポカツール♠♥♦♣AKQJT98765432so.%";
  await Promise.race([
    Promise.all(
      [400, 700].map((weight) => document.fonts.load(font(32, weight), text)),
    ).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
}

function draw(
  ctx: CanvasRenderingContext2D,
  { input, result }: ImageSource,
  height: number,
) {
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    { weight = 700, align = "left" as CanvasTextAlign } = {},
  ) => {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };

  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, WIDTH, height);

  // 結果
  ctx.fillStyle = COLORS.brand800;
  ctx.fillRect(0, 0, WIDTH, RESULT_HEIGHT);
  text("エクイティ", MARGIN, 76, 36, COLORS.brand100);
  text(percentText(result.equity), MARGIN, 218, 136, "#fff");
  const right = WIDTH - MARGIN;
  text("勝率", 640, 136, 36, COLORS.brand100);
  text(percentText(result.winRate), right, 136, 52, "#fff", { align: "right" });
  text("チョップ率", 640, 212, 36, COLORS.brand100);
  text(percentText(result.chopRate), right, 212, 52, "#fff", {
    align: "right",
  });
  text(precisionText(result.equity), MARGIN, 294, 28, COLORS.brand100, {
    weight: 400,
  });

  // ハンドとボード
  const cardsTop = RESULT_HEIGHT + 82;
  const drawCards = (label: string, cards: readonly string[], left: number) => {
    text(label, left, RESULT_HEIGHT + 58, 32, COLORS.ink);
    cards.forEach((card, i) => {
      const x = left + i * (CARD.width + CARD.gap);
      const center = x + CARD.width / 2;
      const color = SUIT_COLORS[card[1]];
      ctx.fillStyle = "#fff";
      ctx.fillRect(x, cardsTop, CARD.width, CARD.height);
      ctx.strokeStyle = COLORS.cardBorder;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, cardsTop, CARD.width, CARD.height);
      text(card[0], center, cardsTop + 68, 60, color, { align: "center" });
      // 絵文字ではなく文字として描く指定（U+FE0E）を付ける
      text(`${suitOf(card).symbol}\uFE0E`, center, cardsTop + 130, 56, color, {
        align: "center",
      });
    });
  };
  drawCards("あなたのハンド", input.heroHand, MARGIN);
  drawCards("ボード", input.board, BOARD_X);
  if (!input.board.length)
    text("なし", BOARD_X, cardsTop + 88, 36, COLORS.muted, { weight: 400 });

  // 相手のレンジ
  input.opponentRanges.forEach((keys, i) => {
    const top = RESULT_HEIGHT + CARDS_HEIGHT + i * RANGE_HEIGHT;
    const range = new Set(keys);
    text(`相手${i + 1}のレンジ`, MARGIN, top + 42, 32, COLORS.ink);
    text(rangeSummary(range), right, top + 42, 30, COLORS.muted, {
      weight: 400,
      align: "right",
    });
    RANGE_KEYS.forEach((key, k) => {
      const x = MARGIN + (k % 13) * CELL.width;
      const y = top + RANGE_HEADING + Math.floor(k / 13) * CELL.height;
      const selected = range.has(key);
      ctx.fillStyle = selected
        ? COLORS.brand700
        : CELL_COLORS[rangeKeyType(key)];
      ctx.fillRect(x, y, CELL.width - CELL.gap, CELL.height - CELL.gap);
      text(
        key,
        x + (CELL.width - CELL.gap) / 2,
        y + 34,
        30,
        selected ? "#fff" : COLORS.ink,
        { align: "center" },
      );
    });
  });

  text("ポカツール", right, height - 32, 30, COLORS.brand700, {
    align: "right",
  });
}

export async function createResultImage(
  source: ImageSource,
): Promise<ResultImage> {
  await loadFonts();

  const height =
    RESULT_HEIGHT +
    CARDS_HEIGHT +
    RANGE_HEIGHT * source.input.opponentRanges.length +
    FOOTER_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas を使用できません");
  draw(ctx, source, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("画像を生成できません");
  return {
    file: new File([blob], `equity-${Date.now()}.png`, { type: "image/png" }),
    url: canvas.toDataURL("image/png"),
    width: WIDTH,
    height,
  };
}
