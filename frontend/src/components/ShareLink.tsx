import { useLocation } from "react-router";
import { buildShareUrl } from "./share";

/** 表示中のページを X でシェアするリンク（CSP のため公式ウィジェットは使わない） */
export function ShareLink() {
  const { pathname } = useLocation();
  return (
    <a
      href={buildShareUrl(window.location.origin, pathname)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:border-brand-600 hover:text-brand-700"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-4 w-4 fill-current"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
      Xでシェア
    </a>
  );
}
