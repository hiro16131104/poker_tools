(() => {
  // ---- ユーティリティ ----
  const parseNum = (val) => {
    const n = parseInt(val.replace(/[,，\s]/g, ""), 10);
    return isNaN(n) ? null : n;
  };

  const formatNum = (val) => {
    const raw = val.replace(/[^\d]/g, "");
    if (!raw) return "";
    return parseInt(raw, 10).toLocaleString("ja-JP");
  };

  // ---- 要素取得 ----
  const stackEl = document.getElementById("stack");
  const sbEl = document.getElementById("sb");
  const bbEl = document.getElementById("bb");
  const anteEl = document.getElementById("ante");
  const bbError = document.getElementById("bb-error");
  const bbResult = document.getElementById("bb-result");
  const mResult = document.getElementById("m-result");
  const mZone = document.getElementById("m-zone");
  const mBars = document.querySelectorAll("#m-gauge i");

  // ---- 入力値の保存と復元（端末内のみ。サーバーには送らない） ----
  const STORAGE_KEY = "stack-calculator";

  const EXPIRE_MS = 6 * 60 * 60 * 1000; // 最後の操作から 6 時間で破棄する
  let lastUsedAt = null; // 最後に操作した時刻（未操作なら null）

  const isExpired = (time) => !(Date.now() - time < EXPIRE_MS);

  const saveInputs = () => {
    lastUsedAt = Date.now();
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          stack: stackEl.value,
          sb: sbEl.value,
          bb: bbEl.value,
          ante: anteEl.checked,
          savedAt: lastUsedAt,
        }),
      );
    } catch {
      // 保存できない環境（ストレージ無効など）では、保存せずに計算だけ続ける
    }
  };

  const restoreInputs = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return;
      if (isExpired(saved.savedAt)) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      stackEl.value = formatNum(String(saved.stack ?? ""));
      sbEl.value = formatNum(String(saved.sb ?? ""));
      bbEl.value = formatNum(String(saved.bb ?? ""));
      anteEl.checked = saved.ante !== false;
      lastUsedAt = saved.savedAt;
    } catch {
      // 読み込めない、または壊れたデータは無視して初期状態で始める
    }
  };

  // ---- M 値ゾーン定義（ゲージの左から順） ----
  const ZONES = [
    { min: 0, bar: "bg-zone-danger", text: "text-zone-danger", name: "危機的な状況" },
    { min: 5, bar: "bg-zone-push", text: "text-zone-push", name: "プッシュ/フォールド圏内" },
    { min: 10, bar: "bg-zone-caution", text: "text-zone-caution", name: "アグレッシブなプレイを推奨" },
    { min: 20, bar: "bg-zone-safe", text: "text-zone-safe", name: "通常プレイ可" },
  ];

  // M 値を表示する（null のときは未計算の表示に戻す）
  const showM = (m) => {
    const active = m === null ? -1 : ZONES.findLastIndex((z) => m >= z.min);
    mResult.textContent = m === null ? "---" : m.toFixed(1);
    ZONES.forEach((z, i) => {
      mBars[i].classList.toggle(z.bar, i === active);
      mBars[i].classList.toggle("bg-white/20", i !== active);
      mResult.classList.toggle(z.text, i === active);
      mZone.classList.toggle(z.text, i === active);
    });
    mZone.classList.toggle("text-brand-100", active < 0);
    mZone.textContent =
      active < 0 ? "スタック・SB・BBを入力してください" : ZONES[active].name;
  };

  // ---- スタック調整の単位ごとの額（未入力なら null） ----
  const unitAmount = (unit) => {
    const bb = parseNum(bbEl.value);
    if (unit === "sb") return parseNum(sbEl.value);
    if (unit === "bb") return bb;
    return bb === null ? null : bb * 2; // アンティは BB と同額
  };

  const UNITS = ["sb", "bb", "bbante"];

  // 調整ボタンに実際の増減額を表示し、額が決まらない間は押せなくする
  const updateAdjust = () => {
    UNITS.forEach((unit) => {
      const amount = unitAmount(unit);
      document.getElementById(`amount-${unit}`).textContent = amount
        ? amount.toLocaleString("ja-JP")
        : "–";
      document.getElementById(`btn-sub-${unit}`).disabled = !amount;
      document.getElementById(`btn-add-${unit}`).disabled = !amount;
    });
    document
      .getElementById("adjust-bbante")
      .classList.toggle("hidden", !anteEl.checked);
  };

  // ---- 計算 ----
  const calculate = () => {
    const stack = parseNum(stackEl.value);
    const sb = parseNum(sbEl.value);
    const bb = parseNum(bbEl.value);
    const bbInvalid = bb !== null && bb <= 0;

    bbError.classList.toggle("hidden", !bbInvalid);
    bbEl.setAttribute("aria-invalid", String(bbInvalid));
    updateAdjust();

    const ready = stack !== null && bb !== null && !bbInvalid;
    bbResult.textContent = ready ? (stack / bb).toFixed(1) : "---";

    const ante = anteEl.checked ? bb : 0;
    showM(ready && sb !== null ? stack / (sb + bb + ante) : null);
  };

  // ---- 利用者の操作による更新（保存時刻もここで延びる） ----
  const update = () => {
    saveInputs();
    calculate();
  };

  // ---- 数値フォーマット（入力中にカンマ区切り） ----
  [stackEl, sbEl, bbEl].forEach((el) => {
    el.addEventListener("input", () => {
      const fromEnd = el.value.length - el.selectionStart;
      el.value = formatNum(el.value);
      const newPos = Math.max(0, el.value.length - fromEnd);
      el.setSelectionRange(newPos, newPos);
      update();
    });
    // 個別クリア（続けて入力できるようフォーカスを戻す）
    document.getElementById(`clear-${el.id}`).addEventListener("click", () => {
      el.value = "";
      el.focus();
      update();
    });
  });

  anteEl.addEventListener("change", update);

  // ---- スタック調整 ----
  const adjustStack = (dir, unit) => {
    const current = parseNum(stackEl.value) ?? 0;
    const next = Math.max(0, current + dir * unitAmount(unit));
    stackEl.value = formatNum(String(next));
    update();
  };

  UNITS.forEach((unit) => {
    document
      .getElementById(`btn-sub-${unit}`)
      .addEventListener("click", () => adjustStack(-1, unit));
    document
      .getElementById(`btn-add-${unit}`)
      .addEventListener("click", () => adjustStack(1, unit));
  });

  // ---- 全リセット ----
  document.getElementById("btn-reset").addEventListener("click", () => {
    [stackEl, sbEl, bbEl].forEach((el) => {
      el.value = "";
    });
    update();
  });

  // ---- 期限切れの確認（ページを開いたまま放置した場合） ----
  const checkExpiry = () => {
    if (lastUsedAt === null || !isExpired(lastUsedAt)) return;
    lastUsedAt = null;
    [stackEl, sbEl, bbEl].forEach((el) => {
      el.value = "";
    });
    anteEl.checked = true;
    // 別のタブで新しく保存された値があれば、それを表示する
    restoreInputs();
    calculate();
  };
  document.addEventListener("visibilitychange", checkExpiry);
  setInterval(checkExpiry, 60 * 1000);

  restoreInputs();
  calculate();
  window.addEventListener("pageshow", () => {
    checkExpiry();
    calculate();
  });
})();
