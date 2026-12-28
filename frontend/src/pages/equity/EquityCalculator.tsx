import { useState } from "react";
import { RequiredBadge } from "../../components/RequiredBadge";
import { Sheet } from "../../components/Sheet";
import { useMediaQuery } from "../../components/useMediaQuery";
import { usePageMeta } from "../../components/usePageMeta";
import type { EquityErrorCode, EquityInput } from "../../equity/calculator";
import { CardPicker, type CardTarget } from "./CardPicker";
import { CardSlots } from "./CardSlots";
import { EquityResultPanel, type Outcome } from "./EquityResultPanel";
import { OpponentList } from "./OpponentList";
import { RangeEditor } from "./RangeEditor";
import { RANGE_KEYS, type Range } from "./ranges";
import type { ImageSource } from "./resultImage";
import { ResultImageSheet } from "./ResultImageSheet";
import { runEquity } from "./runEquity";

const EMPTY_RANGE: Range = new Set();

const ERROR_MESSAGES: Record<EquityErrorCode, string> = {
  EMPTY_RANGE:
    "使用済みのカードを除くと、相手のレンジに該当するハンドが残りません。",
  IMPOSSIBLE_DEAL:
    "カードが足りず、全員に重複なくハンドを配れない組み合わせです。レンジを見直してください。",
};

export function EquityCalculator() {
  usePageMeta(
    "エクイティ計算機｜ポカツール",
    "ヒーローのハンドと相手のレンジを入力して、エクイティ・勝率・チョップ率を計算します。",
  );

  // カードは文字列（例: "Ah"）で、選んだ順に保持する
  const [cards, setCards] = useState<Record<CardTarget, readonly string[]>>({
    hero: [],
    board: [],
  });
  // 相手ごとのレンジ（要素数 = 人数）
  const [ranges, setRanges] = useState<readonly Range[]>([EMPTY_RANGE]);
  const [active, setActive] = useState(0); // レンジ表に表示中の相手
  const [pickerTarget, setPickerTarget] = useState<CardTarget | null>(null);
  const [rangeSheetOpen, setRangeSheetOpen] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // 画像にする計算条件と結果（null ならシートを閉じる）
  const [imageSource, setImageSource] = useState<ImageSource | null>(null);

  // レンジ表の置き場所（PC: 右カラム / スマホ: シート）
  const wide = useMediaQuery("(min-width: 768px)");

  const input: EquityInput = {
    heroHand: cards.hero,
    board: cards.board,
    // 選んだ順によらず同じ入力とみなせるよう、表の順に並べる
    opponentRanges: ranges.map((r) => RANGE_KEYS.filter((key) => r.has(key))),
  };
  const inputKey = JSON.stringify(input);

  const missing = [
    ...(cards.hero.length === 2 ? [] : ["ハンド"]),
    ...ranges.flatMap((r, i) => (r.size ? [] : [`相手${i + 1}のレンジ`])),
  ];

  const changeCount = (count: number) => {
    setRanges((prev) =>
      Array.from({ length: count }, (_, i) => prev[i] ?? EMPTY_RANGE),
    );
    // 人数が増えたら、追加した相手のレンジをすぐ編集できるようにする
    setActive(count > ranges.length ? count - 1 : Math.min(active, count - 1));
  };

  const changeRange = (change: (range: Range) => Range) =>
    setRanges((prev) => prev.map((r, i) => (i === active ? change(r) : r)));

  const selectHand = (key: string, selected: boolean) =>
    changeRange((prev) => {
      if (prev.has(key) === selected) return prev;
      const next = new Set(prev);
      if (selected) next.add(key);
      else next.delete(key);
      return next;
    });

  const calculate = async () => {
    setCalculating(true);
    try {
      const response = await runEquity(input);
      setOutcome(
        response.ok
          ? { inputKey, result: response.result }
          : { inputKey, error: ERROR_MESSAGES[response.code] },
      );
    } catch {
      setOutcome({
        inputKey,
        error: "計算に失敗しました。ページを再読み込みしてお試しください。",
      });
    } finally {
      setCalculating(false);
    }
  };

  const rangeEditor = (
    <RangeEditor
      opponent={active + 1}
      range={ranges[active]}
      onSelect={selectHand}
      onClear={() => changeRange(() => EMPTY_RANGE)}
      onClose={() => setRangeSheetOpen(false)}
    />
  );

  return (
    <>
      <h1 className="mb-3 text-xl font-bold md:text-2xl">エクイティ計算機</h1>

      {/* スマホ: 1 カラム＋下部固定の結果バー / PC: 左に条件と結果、右にレンジ表 */}
      <div className="md:grid md:grid-cols-[19rem_minmax(0,1fr)] md:items-start md:gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <section className="panel space-y-3">
            <div>
              <h2 className="mb-1.5 text-sm font-bold">
                あなたのハンド
                <RequiredBadge />
              </h2>
              <CardSlots
                label="ハンド"
                count={2}
                cards={cards.hero}
                onOpen={() => setPickerTarget("hero")}
              />
            </div>
            <div>
              <h2 className="mb-1.5 text-sm font-bold">
                ボード <span className="font-normal text-muted">（任意）</span>
              </h2>
              <CardSlots
                label="ボード"
                count={5}
                cards={cards.board}
                onOpen={() => setPickerTarget("board")}
              />
            </div>
          </section>

          <OpponentList
            ranges={ranges}
            active={active}
            onCountChange={changeCount}
            onEdit={(index) => {
              setActive(index);
              setRangeSheetOpen(!wide);
            }}
          />

          <EquityResultPanel
            outcome={outcome}
            inputKey={inputKey}
            missing={missing}
            calculating={calculating}
            onCalculate={calculate}
            onSaveImage={(result) => setImageSource({ input, result })}
          />
        </div>

        {wide && <div className="panel min-w-0">{rangeEditor}</div>}
      </div>

      <Sheet
        open={rangeSheetOpen && !wide}
        onClose={() => setRangeSheetOpen(false)}
        labelledBy="range-title"
      >
        {rangeEditor}
      </Sheet>

      <Sheet
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        labelledBy="picker-title"
      >
        {pickerTarget && (
          <CardPicker
            target={pickerTarget}
            initial={cards[pickerTarget]}
            used={cards[pickerTarget === "hero" ? "board" : "hero"]}
            onConfirm={(picked) => {
              setCards((prev) => ({ ...prev, [pickerTarget]: picked }));
              setPickerTarget(null);
            }}
            onClose={() => setPickerTarget(null)}
          />
        )}
      </Sheet>

      <Sheet
        open={imageSource !== null}
        onClose={() => setImageSource(null)}
        labelledBy="image-title"
      >
        {imageSource && (
          <ResultImageSheet
            source={imageSource}
            onClose={() => setImageSource(null)}
          />
        )}
      </Sheet>
    </>
  );
}
