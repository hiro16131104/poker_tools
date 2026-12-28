import {
  calculateJamPoints,
  entryPoints,
  timePoints,
  type JamConditions,
} from "./jam";

/** 符号付きの表示（0 は ±0） */
function formatSigned(n: number): string {
  if (n === 0) return "±0";
  return n > 0 ? `+${n}` : `−${-n}`;
}

interface Props {
  /** 計算の条件。入力が揃っていなければ null */
  conditions: JamConditions | null;
  /** 入力エラーがある */
  invalid: boolean;
}

/** 順位ごとの獲得ポイントの一覧 */
export function JamPointsTable({ conditions, invalid }: Props) {
  return (
    <section
      aria-label="計算結果"
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      {conditions ? (
        <PointsTable conditions={conditions} />
      ) : (
        <p className="p-4 text-sm text-muted">
          {invalid
            ? "入力内容を確認してください。"
            : "延べエントリー数を入力すると、順位ごとの獲得ポイントを表示します。"}
        </p>
      )}
    </section>
  );
}

function PointsTable({ conditions }: { conditions: JamConditions }) {
  const entry = entryPoints(conditions.entryCount);
  const time = formatSigned(timePoints(conditions.minutes));
  return (
    <table className="w-full text-right tabular-nums">
      <caption className="bg-brand-800 px-3 pt-3 text-left text-sm font-bold text-white">
        順位ごとの獲得ポイント（入賞{conditions.paidPlaces}名）
      </caption>
      <thead className="whitespace-nowrap bg-brand-800 text-xs text-brand-100">
        <tr className="[&>th]:px-1 [&>th]:sm:px-2 [&>th]:py-2 [&>th]:font-medium">
          <th scope="col" className="!pl-3 text-left">
            順位
          </th>
          <th scope="col">エントリー</th>
          <th scope="col">成績</th>
          <th scope="col">時間効率</th>
          <th scope="col" className="!pr-3">
            合計
          </th>
        </tr>
      </thead>
      <tbody className="whitespace-nowrap [&>tr>*]:px-1 [&>tr>*]:sm:px-2 [&>tr>*]:py-2 [&>tr]:border-t [&>tr]:border-line">
        {calculateJamPoints(conditions).map(({ rank, result, total }) => (
          <tr key={rank}>
            <th scope="row" className="!pl-3 text-left font-medium">
              {rank}位
            </th>
            <td>{entry}</td>
            <td>{result}</td>
            <td>{time}</td>
            <td className="!pr-3 text-lg font-bold text-brand-700">{total}</td>
          </tr>
        ))}
        {conditions.paidPlaces < conditions.entries && (
          <tr className="bg-ground">
            <th scope="row" className="!pl-3 text-left font-medium">
              入賞外
            </th>
            <td>{entry}</td>
            <td>–</td>
            <td>–</td>
            <td className="!pr-3 text-lg font-bold">{entry}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
