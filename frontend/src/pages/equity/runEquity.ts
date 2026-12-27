import type { EquityInput } from "../../equity/calculator";
import type { EquityResponse } from "../../equity/worker";

/** Web Worker でエクイティを計算する。Worker を実行できなければ reject する。 */
export function runEquity(input: EquityInput): Promise<EquityResponse> {
  const worker = new Worker(
    new URL("../../equity/worker.ts", import.meta.url),
    {
      type: "module",
    },
  );
  return new Promise<EquityResponse>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<EquityResponse>) => resolve(e.data);
    worker.onerror = reject;
    worker.postMessage(input);
  }).finally(() => worker.terminate());
}
