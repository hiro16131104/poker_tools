import { useEffect, useState } from "react";
import type { StackInputs } from "./stack";
import { isExpired, loadInputs, saveInputs } from "./storage";

/** 端末内に保存される入力値。返り値の 2 つ目で一部の値を更新する。 */
export function useStackInputs() {
  const [{ inputs, savedAt }, setSaved] = useState(loadInputs);

  const update = (changes: Partial<StackInputs>) => {
    const next = { inputs: { ...inputs, ...changes }, savedAt: Date.now() };
    setSaved(next);
    saveInputs(next.inputs, next.savedAt);
  };

  // ページを開いたまま放置した場合も、期限が切れたら初期状態に戻す。
  // 別のタブで新しく保存された値があれば、それを表示する
  useEffect(() => {
    const checkExpiry = () => {
      if (savedAt !== null && isExpired(savedAt)) setSaved(loadInputs());
    };
    const timer = setInterval(checkExpiry, 60 * 1000);
    document.addEventListener("visibilitychange", checkExpiry);
    window.addEventListener("pageshow", checkExpiry);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkExpiry);
      window.removeEventListener("pageshow", checkExpiry);
    };
  }, [savedAt]);

  return [inputs, update] as const;
}
