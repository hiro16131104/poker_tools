import { useEffect } from "react";

/** ページごとのタイトルと説明文を設定する。 */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
  }, [title, description]);
}
