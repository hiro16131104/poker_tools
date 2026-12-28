import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

/** Service Worker を登録し、新しい版があるときに更新を案内する */
export function UpdateNotice() {
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registered) => setRegistration(registered),
  });

  // ホーム画面から起動すると開いたままになりやすいので、画面に戻ったときにも確認する
  useEffect(() => {
    if (!registration) return;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      // オフラインなどで確認できなければ、次の機会に任せる
      registration.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [registration]);

  return (
    <div role="status">
      {needRefresh && (
        <div className="border-b border-brand-200 bg-brand-100 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 py-2">
            <p className="text-sm font-medium">新しい版があります</p>
            <button
              type="button"
              className="h-11 shrink-0 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white transition-colors hover:bg-brand-600"
              onClick={() => updateServiceWorker(true)}
            >
              更新する
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
