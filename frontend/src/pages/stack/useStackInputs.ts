import { useState } from "react";
import type { StackInputs } from "./stack";
import { loadInputs, saveInputs } from "./storage";

/** 端末内に保存される入力値。返り値の 2 つ目で一部の値を更新する。 */
export function useStackInputs() {
  const [inputs, setInputs] = useState(loadInputs);

  const update = (changes: Partial<StackInputs>) => {
    const next = { ...inputs, ...changes };
    setInputs(next);
    saveInputs(next);
  };

  return [inputs, update] as const;
}
