/** 画面を止めずにエクイティを計算するための Web Worker。 */

import {
  calculateEquity,
  EquityError,
  type EquityErrorCode,
  type EquityInput,
  type EquityResult,
} from "./calculator";

export type EquityResponse =
  | { ok: true; result: EquityResult }
  | { ok: false; code: EquityErrorCode };

self.onmessage = ({ data }: MessageEvent<EquityInput>) => {
  let response: EquityResponse;
  try {
    response = { ok: true, result: calculateEquity(data) };
  } catch (error) {
    // 想定外のエラーは呼び出し側の onerror に届ける
    if (!(error instanceof EquityError)) throw error;
    response = { ok: false, code: error.code };
  }
  self.postMessage(response);
};
