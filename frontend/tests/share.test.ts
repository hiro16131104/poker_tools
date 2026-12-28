import { describe, expect, it } from "vitest";
import { buildShareUrl } from "../src/components/share";

const ORIGIN = "https://example.com";

describe("buildShareUrl", () => {
  it("ツールのページでは、そのツールの名前と URL を入れる", () => {
    const url = new URL(buildShareUrl(ORIGIN, "/stack-calculator"));
    expect(url.origin + url.pathname).toBe("https://x.com/intent/tweet");
    expect(url.searchParams.get("text")).toBe("スタック計算機｜ポカツール");
    expect(url.searchParams.get("url")).toBe(`${ORIGIN}/stack-calculator`);
  });

  it("末尾に「/」が付いていても、そのツールを紹介する", () => {
    const url = new URL(buildShareUrl(ORIGIN, "/jam-calculator/"));
    expect(url.searchParams.get("url")).toBe(`${ORIGIN}/jam-calculator`);
  });

  it.each(["/", "/unknown"])("%s ではトップページを紹介する", (pathname) => {
    const url = new URL(buildShareUrl(ORIGIN, pathname));
    expect(url.searchParams.get("text")).toBe("ポカツール｜ポーカー計算ツール");
    expect(url.searchParams.get("url")).toBe(`${ORIGIN}/`);
  });
});
