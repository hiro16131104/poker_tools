import { useEffect, useState } from "react";
import { Sheet } from "./Sheet";
import { useMediaQuery } from "./useMediaQuery";

/** ブラウザがアプリとして追加できると判断したときのイベント（Chrome や Edge のみ。標準の型定義にない） */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

const GUIDES = [
  {
    device: "iPhone・iPad（Safari）",
    steps: [
      "共有ボタン（四角から上矢印が出た形）を押す。見当たらないときは「…」から「共有」を選ぶ",
      "「ホーム画面に追加」を選ぶ。見当たらないときは、下にスクロールするか「もっと見る」を押す",
      "「追加」を押す",
    ],
  },
  {
    device: "Android（Chrome）",
    steps: [
      "右上のメニュー（︙）を押す",
      "「ホーム画面に追加」または「アプリをインストール」を選び、画面の案内に従う",
    ],
  },
  {
    device: "パソコン（Chrome・Edge）",
    steps: ["アドレスバーの右側に出るインストールのアイコンを押す"],
  },
];

/** ホーム画面への追加方法を開くボタン（ホーム画面から起動しているときは表示しない） */
export function InstallGuide() {
  const installed = useMediaQuery("(display-mode: standalone)");
  const [open, setOpen] = useState(false);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault(); // ブラウザの案内は出さず、シートのボタンから追加する
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", keep);
    return () => window.removeEventListener("beforeinstallprompt", keep);
  }, []);

  if (installed) return null;

  const install = () => {
    // 同じイベントは 1 回しか使えないため、結果によらず手放す
    installEvent?.prompt().catch(() => {});
    setInstallEvent(null);
    setOpen(false);
  };

  return (
    <>
      <button type="button" className="btn-quiet" onClick={() => setOpen(true)}>
        ホーム画面に追加
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="install-title"
      >
        <div className="text-left text-sm text-ink">
          <div className="flex items-center justify-between">
            <h2 id="install-title" className="text-base font-bold">
              ホーム画面に追加
            </h2>
            <button
              type="button"
              className="btn-quiet w-11"
              aria-label="閉じる"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
          <p>アプリのように起動でき、一度開いた後はオフラインでも使えます。</p>
          {installEvent && (
            <button
              type="button"
              className="btn-primary mt-3 w-full"
              onClick={install}
            >
              この端末に追加
            </button>
          )}
          {GUIDES.map(({ device, steps }) => (
            <section key={device} className="mt-4">
              <h3 className="font-bold">{device}</h3>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
          <p className="mt-4 text-xs text-muted">
            XやLINEなどのアプリ内で開いている場合は追加できないことがあります。SafariやChromeで開き直してください。
          </p>
        </div>
      </Sheet>
    </>
  );
}
