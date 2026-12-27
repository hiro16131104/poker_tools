import { Link } from "react-router";
import { usePageMeta } from "../components/usePageMeta";

export function NotFound() {
  usePageMeta("ページが見つかりません｜ポカツール", "");
  return (
    <>
      <h1 className="mb-3 text-xl font-bold md:text-2xl">
        ページが見つかりません
      </h1>
      <Link to="/" className="btn-primary">
        ツール一覧へ
      </Link>
    </>
  );
}
