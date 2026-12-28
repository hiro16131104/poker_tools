import { useState } from "react";
import { usePageMeta } from "../../components/usePageMeta";
import { NumberField } from "../stack/NumberField";
import { parseNum } from "../stack/stack";
import { defaultPaidPlaces, MAX_ENTRIES, PLAY_MINUTES } from "./jam";
import { JamPointsTable } from "./JamPointsTable";

const LAST_MINUTES = PLAY_MINUTES[PLAY_MINUTES.length - 1];

function formatMinutes(minutes: number): string {
  const rest = minutes % 60;
  const time = `${Math.floor(minutes / 60)}時間${rest ? `${rest}分` : ""}`;
  return minutes === LAST_MINUTES ? `${time}以上` : time;
}

export function JamCalculator() {
  usePageMeta(
    "POKER Jam ポイント計算機｜ポカツール",
    "POKER Jam Ranking（Season 3以降）で獲得できるポイントを、エントリー数とプレイ時間から順位ごとに一覧で計算します。",
  );
  const [entriesText, setEntriesText] = useState("");
  const [paidText, setPaidText] = useState(""); // 空なら自動計算の値を使う
  const [entryCount, setEntryCount] = useState(1);
  const [minutes, setMinutes] = useState(180);

  const entries = parseNum(entriesText);
  const entriesInvalid =
    entries !== null &&
    (!Number.isInteger(entries) || entries < 1 || entries > MAX_ENTRIES);
  const validEntries = entriesInvalid ? null : entries;
  const autoPaid = validEntries && defaultPaidPlaces(validEntries);
  const paidPlaces = parseNum(paidText) ?? autoPaid;
  const paidInvalid =
    validEntries !== null &&
    paidPlaces !== null &&
    (!Number.isInteger(paidPlaces) ||
      paidPlaces < 1 ||
      paidPlaces > validEntries);

  const conditions =
    validEntries !== null && paidPlaces !== null && !paidInvalid
      ? { entries: validEntries, paidPlaces, entryCount, minutes }
      : null;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-xl font-bold md:text-2xl">
        POKER Jam <span className="inline-block">ポイント計算機</span>
      </h1>
      <p className="mb-3 mt-1 text-sm text-muted">
        Season 3（2027年1月1日〜）の計算方法による目安です。
      </p>

      <div className="space-y-3 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start md:gap-4 md:space-y-0">
        <section aria-label="入力" className="panel space-y-3">
          <NumberField
            id="entries"
            label="延べエントリー数"
            help="リエントリーを含む大会全体の合計"
            required
            placeholder="例: 30"
            value={entriesText}
            onChange={(value) => {
              setEntriesText(value);
              setPaidText(""); // 前の大会の入賞人数を残さない
            }}
            error={{ id: "entries-error", active: entriesInvalid }}
          />
          <p
            id="entries-error"
            role="alert"
            className={`text-sm text-red-700 ${entriesInvalid ? "" : "hidden"}`}
          >
            1〜{MAX_ENTRIES.toLocaleString("ja-JP")}の整数を入力してください。
          </p>

          <NumberField
            id="paid"
            label="入賞人数（任意・空欄なら上位15%）"
            placeholder={autoPaid ? `自動: ${autoPaid}` : "自動"}
            value={paidText}
            onChange={setPaidText}
            error={{ id: "paid-error", active: paidInvalid }}
          />
          <p
            id="paid-error"
            role="alert"
            className={`text-sm text-red-700 ${paidInvalid ? "" : "hidden"}`}
          >
            1〜延べエントリー数の整数を
            <span className="inline-block">入力してください。</span>
          </p>

          <fieldset>
            <legend className="mb-1 text-sm font-medium">
              自分のエントリー回数
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((count) => (
                <label
                  key={count}
                  className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-400 font-medium has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700"
                >
                  <input
                    type="radio"
                    name="entry-count"
                    className="h-4 w-4 accent-brand-700"
                    checked={entryCount === count}
                    onChange={() => setEntryCount(count)}
                  />
                  {count === 1 ? "1回" : "2回以上"}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="minutes"
              className="mb-1 block text-sm font-medium"
            >
              プレイ時間
            </label>
            <select
              id="minutes"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              aria-describedby="minutes-help"
              className="h-12 w-full rounded-lg border border-gray-400 bg-white px-3 text-lg font-medium focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              {PLAY_MINUTES.map((value) => (
                <option key={value} value={value}>
                  {formatMinutes(value)}
                </option>
              ))}
            </select>
            <p id="minutes-help" className="mt-1 text-xs text-muted">
              着席から離席までの合計（開始前の待ち時間は最大1時間まで）
            </p>
          </div>
        </section>

        <JamPointsTable
          conditions={conditions}
          invalid={entriesInvalid || paidInvalid}
        />
      </div>

      <section className="mt-4 text-xs leading-relaxed text-muted">
        <h2 className="font-bold">計算について</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>どの順位も、入力したプレイ時間で計算しています。</li>
          <li>
            入賞人数の端数は切り上げ、成績ptの端数は四捨五入、入賞2名のときの2位の順位係数は0.60としています。いずれも公式には確認できていないため、実際のポイントと異なることがあります。
          </li>
          <li>1時間未満のプレイ時間は、公式の表に値がないため選べません。</li>
          <li>
            POKER Jamの公式ツールではありません。計算方法は変更されることがあります。
          </li>
        </ul>
        <p className="mt-1 flex flex-wrap">
          <a
            href="https://note.com/waitinglist/n/n3156416d16ae"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-quiet -ml-3 underline"
          >
            公式: ポイントの仕組み
          </a>
          <a
            href="https://note.com/waitinglist/n/n6463809515f3"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-quiet -ml-3 underline sm:ml-0"
          >
            公式: Season 3以降のポイント
          </a>
        </p>
      </section>
    </div>
  );
}
