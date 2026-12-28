import { Link, NavLink, Outlet, ScrollRestoration } from "react-router";
import { InstallGuide } from "./InstallGuide";
import { ShareLink } from "./ShareLink";
import { TOOLS } from "./tools";
import { UpdateNotice } from "./UpdateNotice";

/** 問い合わせ先（管理人の X アカウント） */
const CONTACT_URL = "https://x.com/Hiro16131104";

const isDev = import.meta.env.MODE !== "production";

/** 全ページ共通のヘッダーとフッター */
export function Layout() {
  return (
    <div className="app flex min-h-screen flex-col">
      <header className="bg-brand-900 pt-[env(safe-area-inset-top)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between">
          <Link
            to="/"
            aria-label="ポカツール トップ"
            className="flex min-h-[44px] items-center gap-2 font-bold"
          >
            <img
              src="/favicon.svg"
              alt=""
              width="32"
              height="32"
              className="shrink-0"
            />
            {/* アプリ名は画面幅によらず常に表示する（狭い幅では DEV バッジを下に置く） */}
            <span className="flex flex-col items-start gap-1 whitespace-nowrap leading-none sm:flex-row sm:items-center sm:gap-2">
              <span>ポカツール</span>
              {isDev && (
                <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-xs font-bold leading-none text-yellow-900">
                  DEV
                </span>
              )}
            </span>
          </Link>
          {/* ツールの切り替え（画面幅によらず常に表示する） */}
          <nav aria-label="ツール" className="flex self-stretch">
            {TOOLS.map(({ path, label }) => (
              <NavLink
                key={path}
                to={path}
                className="flex items-center whitespace-nowrap border-y-[3px] border-transparent px-2.5 text-sm font-medium text-brand-200 transition-colors hover:text-white aria-[current=page]:border-b-white aria-[current=page]:text-white sm:px-4"
              >
                {label}
                <span className="hidden sm:inline">計算機</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <UpdateNotice />

      <main className="mx-auto w-full max-w-[66rem] flex-1 pb-5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-3 md:pt-5">
        <Outlet />
      </main>

      <footer className="py-3 text-center text-xs text-muted">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <ShareLink />
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-quiet"
          >
            お問い合わせ（X）
          </a>
          <InstallGuide />
        </div>
        <p className="mt-2">&copy; 2026 ポカツール</p>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
