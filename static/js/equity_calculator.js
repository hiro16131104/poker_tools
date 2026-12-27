(() => {
  // ━━━━ カード定義 ━━━━
  const RANKS = ['A','K','Q','J','T','9','8','7','6','5','4','3','2'];
  const SUITS = [
    { key: 's', symbol: '♠', cls: 'spade' },
    { key: 'h', symbol: '♥', cls: 'heart' },
    { key: 'd', symbol: '♦', cls: 'diamond' },
    { key: 'c', symbol: '♣', cls: 'club' },
  ];
  const TOTAL_COMBOS = 1326; // C(52,2)
  const TRIALS = 200_000;    // サーバー側のシミュレーション試行回数

  // ━━━━ 状態管理 ━━━━
  // カードは文字列（例: 'Ah'）で、選んだ順に保持する
  const cards = { hero: [], board: [] };
  // 相手ごとの選択済みレンジキー
  const oppRanges = { 1: new Set(), 2: new Set(), 3: new Set() };
  let numOpponents = 1;
  let activeOpp = 1;         // レンジ表に表示中の相手
  let calculating = false;
  let outcome = null;        // 直近の計算 { key, data } または { key, error }

  const $ = id => document.getElementById(id);

  // ━━━━ カードの描画 ━━━━
  // ランクとスートの span をボタンに入れる（XSS 防止のため innerHTML は使わない）
  function fillCard(el, card) {
    const suit = SUITS.find(s => s.key === card[1]);
    const rankEl = document.createElement('span');
    rankEl.textContent = card[0];
    const suitEl = document.createElement('span');
    suitEl.textContent = suit.symbol;
    el.replaceChildren(rankEl, suitEl);
    el.classList.add(suit.cls);
    return card[0] + suit.symbol;
  }

  function renderSlots() {
    document.querySelectorAll('.card-slot').forEach(el => {
      const [target, , index] = el.id.split('-');
      const card = cards[target][Number(index)];
      el.className = 'card-slot';
      let value = '未選択';
      if (card) {
        el.classList.add('filled');
        value = fillCard(el, card);
      } else {
        el.textContent = '+';
      }
      el.setAttribute('aria-label', `${el.dataset.label}: ${value}`);
    });
  }

  // ━━━━ カード選択シート ━━━━
  const PICKER = {
    hero:  { title: 'あなたのハンド', max: 2, counts: [0, 2],       guide: '2枚選んでください' },
    board: { title: 'ボード',         max: 5, counts: [0, 3, 4, 5], guide: '3〜5枚選んでください' },
  };
  const pickerDialog = $('picker-dialog');
  let pickerTarget = 'hero';
  let picked = [];
  const cardButtons = new Map(); // カード文字列 → ボタン

  // 52 枚のボタンを一度だけ生成する
  function buildPicker() {
    SUITS.forEach(suit => {
      const group = document.createElement('div');
      group.className = 'suit-group';
      RANKS.forEach(rank => {
        const card = rank + suit.key;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'card-btn';
        btn.setAttribute('aria-label', fillCard(btn, card));
        btn.addEventListener('click', () => togglePicked(card));
        cardButtons.set(card, btn);
        group.appendChild(btn);
      });
      $('card-picker-grid').appendChild(group);
    });
  }

  function openPicker(target) {
    pickerTarget = target;
    picked = [...cards[target]];
    $('picker-title').textContent = PICKER[target].title;
    renderPicker();
    pickerDialog.showModal();
  }

  function renderPicker() {
    const { max, counts, guide } = PICKER[pickerTarget];
    const usedElsewhere = cards[pickerTarget === 'hero' ? 'board' : 'hero'];
    const full = picked.length >= max;
    cardButtons.forEach((btn, card) => {
      const selected = picked.includes(card);
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
      // 使用中のカードと、上限に達した後の未選択カードは選べない
      btn.disabled = usedElsewhere.includes(card) || (full && !selected);
    });
    $('picker-status').textContent =
      `${guide}（選択中 ${picked.length}枚）`;
    $('picker-confirm').disabled = !counts.includes(picked.length);
  }

  function togglePicked(card) {
    picked = picked.includes(card)
      ? picked.filter(c => c !== card)
      : [...picked, card];
    renderPicker();
  }

  function confirmPicker() {
    cards[pickerTarget] = picked;
    pickerDialog.close();
    renderSlots();
    renderResult();
  }

  // ━━━━ レンジ ━━━━
  // マトリックスのセル位置からレンジキーを生成する（ri=行、ci=列、0=A…12=2）
  function rangeKey(ri, ci) {
    if (ri === ci) return RANKS[ri] + RANKS[ci];
    if (ri < ci)  return RANKS[ri] + RANKS[ci] + 's';
    return RANKS[ci] + RANKS[ri] + 'o';
  }

  // レンジキーに対応するコンボ数を返す
  function comboCount(key) {
    if (key.length === 2) return 6;
    return key.endsWith('s') ? 4 : 12;
  }

  // 13×13 のキーを左上から順に並べたもの
  const RANGE_KEYS = RANKS.flatMap((_, ri) => RANKS.map((_, ci) => rangeKey(ri, ci)));
  const CELL_TYPES = { s: 'suited', o: 'offsuit' };

  const rangeGrid = $('range-grid');
  const rangeDialog = $('range-dialog');

  function buildRangeCells() {
    RANGE_KEYS.forEach(key => {
      const cell = document.createElement('div');
      cell.className = `range-cell ${CELL_TYPES[key[2]] ?? 'pair'}`;
      cell.dataset.key = key;
      cell.textContent = key;
      rangeGrid.appendChild(cell);
    });
    for (let n = 1; n <= 3; n++) {
      $(`opp-thumb-${n}`).append(...RANGE_KEYS.map(() => document.createElement('i')));
    }
  }

  function rangeSummary(oppNum) {
    let total = 0;
    oppRanges[oppNum].forEach(key => { total += comboCount(key); });
    return `${((total / TOTAL_COMBOS) * 100).toFixed(1)}%・${total}コンボ`;
  }

  // 選択中の相手のレンジ表を描画する
  function renderRangeEditor() {
    const range = oppRanges[activeOpp];
    $('range-title').textContent = `相手${activeOpp}のレンジ`;
    $('range-count').textContent = `選択中 ${rangeSummary(activeOpp)}`;
    for (const cell of rangeGrid.children) {
      cell.classList.toggle('selected', range.has(cell.dataset.key));
    }
  }

  // 相手の一覧（人数・縮小図・割合）を描画する
  function renderOpponents() {
    document.querySelectorAll('[data-count]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.count) === numOpponents));
    });
    for (let n = 1; n <= 3; n++) {
      const row = $(`opp-row-${n}`);
      row.classList.toggle('hidden', n > numOpponents);
      row.setAttribute('aria-current', String(n === activeOpp));
      $(`opp-summary-${n}`).textContent =
        oppRanges[n].size ? rangeSummary(n) : '未設定';
      [...$(`opp-thumb-${n}`).children].forEach((dot, i) => {
        dot.classList.toggle('selected', oppRanges[n].has(RANGE_KEYS[i]));
      });
    }
  }

  function rangeChanged() {
    renderRangeEditor();
    renderOpponents();
    renderResult();
  }

  // レンジ表の置き場所を画面幅に合わせる（PC: 右カラム / スマホ: シート）
  const wide = window.matchMedia('(min-width: 768px)');
  function placeRangeEditor() {
    if (rangeDialog.open) rangeDialog.close();
    (wide.matches ? $('range-host') : rangeDialog).appendChild($('range-editor'));
  }

  function editRange(oppNum) {
    activeOpp = oppNum;
    rangeChanged();
    if (!wide.matches) rangeDialog.showModal();
  }

  function setNumOpponents(n) {
    // 人数が増えたら、追加した相手のレンジをすぐ編集できるようにする
    activeOpp = n > numOpponents ? n : Math.min(activeOpp, n);
    numOpponents = n;
    // 非表示になる相手のレンジはクリアする
    for (let i = n + 1; i <= 3; i++) oppRanges[i].clear();
    rangeChanged();
  }

  // ━━━━ ドラッグ / タッチ操作によるセル選択 ━━━━
  function attachDragHandlers() {
    let dragMode = null; // 'select' | 'deselect' | null（ドラッグしていない）

    function applyAt(x, y) {
      const cell = document.elementFromPoint(x, y)?.closest('.range-cell');
      if (!cell) return;
      const range = oppRanges[activeOpp];
      const { key } = cell.dataset;
      // 最初に触れたセルの状態で、選択と解除のどちらにするかを決める
      dragMode ??= range.has(key) ? 'deselect' : 'select';
      if (dragMode === 'select') range.add(key);
      else range.delete(key);
      cell.classList.toggle('selected', dragMode === 'select');
      $('range-count').textContent = `選択中 ${rangeSummary(activeOpp)}`;
    }

    function endDrag() {
      if (!dragMode) return;
      dragMode = null;
      rangeChanged();
    }

    rangeGrid.addEventListener('pointerdown', e => {
      // 2 本目以降の指と、マウスの左ボタン以外は無視する
      if (!e.isPrimary || e.button !== 0) return;
      applyAt(e.clientX, e.clientY);
    });
    rangeGrid.addEventListener('pointermove', e => {
      if (dragMode && e.isPrimary) applyAt(e.clientX, e.clientY);
    });
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
  }

  // ━━━━ 計算と結果表示 ━━━━
  // 画面操作だけで起こり得る API エラーの日本語表示
  const ERROR_MESSAGES = {
    'Opponent range is empty after filtering dead cards.':
      '使用済みのカードを除くと、相手のレンジに該当するハンドが残りません。',
    'Opponent ranges cannot be dealt without sharing cards.':
      'カードが足りず、全員に重複なくハンドを配れない組み合わせです。レンジを見直してください。',
  };

  // 現在の入力から API に送る JSON を作る（入力が変わったかどうかの比較にも使う）
  function requestJson() {
    const opponents = [];
    for (let i = 1; i <= numOpponents; i++) {
      opponents.push({ range_keys: RANGE_KEYS.filter(k => oppRanges[i].has(k)) });
    }
    return JSON.stringify({ hero_hand: cards.hero, board: cards.board, opponents });
  }

  // 未入力の項目を案内する文を返す（揃っていれば空文字）
  function missingMessage() {
    const missing = [];
    if (cards.hero.length !== 2) missing.push('ハンド');
    for (let i = 1; i <= numOpponents; i++) {
      if (oppRanges[i].size === 0) missing.push(`相手${i}のレンジ`);
    }
    return missing.length ? `未入力: ${missing.join('、')}` : '';
  }

  // エクイティの 95% 信頼区間の誤差幅（±1.96 * sqrt(p*(1-p)/N)）
  function marginText(equity) {
    const p = equity / 100;
    return `±${(1.96 * Math.sqrt(p * (1 - p) / TRIALS) * 100).toFixed(2)}%`;
  }

  // 計算ボタン・結果の数値・案内文を現在の状態に合わせる
  function renderResult() {
    const missing = missingMessage();
    const current = outcome !== null && outcome.key === requestJson();
    const data = outcome?.data;

    const btn = $('calc-btn');
    btn.disabled = calculating || missing !== '';
    btn.textContent = calculating ? '計算中…' : '計算する';

    const fmt = v => (data ? `${v.toFixed(1)}%` : '--.-%');
    $('result-equity').textContent = fmt(data?.equity);
    $('result-win').textContent = fmt(data?.win_rate);
    $('result-chop').textContent = fmt(data?.chop_rate);
    // 入力を変えた後の古い結果は薄く表示する
    $('result-values').classList.toggle('opacity-50', Boolean(data) && !current);

    let status = missing;
    if (calculating) status = '20万回のシミュレーションを実行しています';
    else if (current && outcome.error) status = outcome.error;
    else if (!missing && current) status = `20万回の試行による近似値（誤差の目安 ${marginText(data.equity)}）`;
    else if (!missing && data) status = '入力が変わりました。もう一度計算してください';
    const statusEl = $('calc-status');
    statusEl.textContent = status;
    const isError = !calculating && current && Boolean(outcome.error);
    statusEl.classList.toggle('text-zone-danger', isError);
    statusEl.classList.toggle('text-brand-100', !isError);
  }

  async function runCalculation() {
    const key = requestJson();
    calculating = true;
    renderResult();
    try {
      const res = await fetch('/equity-calculator/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: key,
      });
      const data = await res.json();
      outcome = res.ok
        ? { key, data }
        : { key, error: ERROR_MESSAGES[data.error] || data.error || '計算に失敗しました。' };
    } catch (e) {
      outcome = { key, error: '通信エラーが発生しました。もう一度お試しください。' };
    } finally {
      calculating = false;
      renderResult();
    }
  }

  // ━━━━ 初期化 ━━━━
  // data-action 属性を持つボタンの処理（CSP でインラインハンドラを禁止しているため）
  const ACTIONS = {
    'open-picker': el => openPicker(el.dataset.target),
    'close-picker': () => pickerDialog.close(),
    'clear-picker': () => { picked = []; renderPicker(); },
    'confirm-picker': confirmPicker,
    'edit-range': el => editRange(Number(el.dataset.opp)),
    'clear-range': () => { oppRanges[activeOpp].clear(); rangeChanged(); },
    'close-range': () => rangeDialog.close(),
    'set-opponents': el => setNumOpponents(Number(el.dataset.count)),
    'calculate': runCalculation,
  };
  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => ACTIONS[el.dataset.action](el));
  });

  // シートの背景（dialog 要素の矩形の外側）を押したら閉じる
  [pickerDialog, rangeDialog].forEach(dialog => {
    dialog.addEventListener('pointerdown', e => {
      const r = dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right
        && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        e.preventDefault();
        dialog.close();
      }
    });
  });

  buildPicker();
  buildRangeCells();
  attachDragHandlers();
  placeRangeEditor();
  wide.addEventListener('change', placeRangeEditor);
  renderSlots();
  rangeChanged();
})();
