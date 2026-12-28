import { TOOLS } from "./tools";

/** 表示中のページを紹介する X の投稿画面の URL を作る（ツール以外のページではトップを紹介する） */
export function buildShareUrl(origin: string, pathname: string): string {
  // 末尾に「/」が付いた URL でも同じ画面が表示される
  const page = pathname.replace(/\/+$/, "");
  const tool = TOOLS.find(({ path }) => path === page);
  const params = new URLSearchParams({
    text: tool
      ? `${tool.name}｜ポカツール`
      : "ポカツール｜ポーカー計算ツール",
    url: origin + (tool?.path ?? "/"),
  });
  return `https://x.com/intent/tweet?${params}`;
}
