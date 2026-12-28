import { TOOLS } from "./tools";

/** 表示中のページを紹介する X の投稿画面の URL を作る（ツール以外のページではトップを紹介する） */
export function buildShareUrl(origin: string, pathname: string): string {
  const tool = TOOLS.find(({ path }) => path === pathname);
  const params = new URLSearchParams({
    text: tool
      ? `${tool.label}計算機｜ポカツール`
      : "ポカツール｜ポーカー計算ツール",
    url: origin + (tool?.path ?? "/"),
  });
  return `https://x.com/intent/tweet?${params}`;
}
