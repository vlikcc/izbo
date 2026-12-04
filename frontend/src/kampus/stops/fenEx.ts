/* eslint-disable */
// @ts-nocheck — ilkokul-platformu prototipinden (js/fen-ex.js) olduğu gibi taşındı.
// Mantık bilerek değiştirilmedi: modül kendi DOM'unu çizer, React bileşeni (FenExercises.tsx) yalnızca
// mount(container, q, opts) ile yerleştirir ve dönen { check, isReady } denetleyicisini kullanır.
// Değişenler: UI.esc / UI.sfx yerine kampüs çekirdeğinin esc / sfx'i; görsel yolları /kampus/ altında.
import { esc as kEsc, sfx } from '../core';

const UI = { esc: kEsc, sfx };

// Zengin Fen Bilimleri etkileşimli alıştırmaları (akıllı tahta dostu: tıkla tut -> tıkla bırak).
// Platformun mevcut is-space alıştırma şablonu (#qbox) içine doğrudan yerleşir.
export const FenEx = (() => {
  const esc = s => (typeof UI !== 'undefined' && UI.esc ? UI.esc(s) : String(s ?? ''));

  function isFenType(type) {
    return typeof type === 'string' && type.startsWith('fen-');
  }

  function makeInitialData(q, alreadyDone) {
    const data = { placements: {}, picked: {}, foundWords: [], locked: {}, wrongCount: 0, done: !!alreadyDone };
    if (alreadyDone) {
      if (q.type === 'fen-sort') {
        q.items.forEach(it => { data.placements[it.key] = it.cat; data.locked[it.key] = true; });
      } else if (q.type === 'fen-remote') {
        q.items.forEach(it => { if (it.correct) { data.picked[it.key] = true; data.locked[it.key] = true; } });
      } else if (q.type === 'fen-wordsearch') {
        data.foundWords = q.words.map(w => w.word);
      } else if (q.type === 'fen-rocket-tf') {
        q.items.forEach(it => { data.placements[it.key] = it.answer; data.locked[it.key] = true; });
      } else {
        q.items.forEach(it => { data.placements[it.key] = it.answer; data.locked[it.key] = true; });
      }
    }
    return data;
  }

  function mount(container, q, opts = {}) {
    const onReady = opts.onReady || (() => {});
    const onToast = opts.onToast || (() => {});
    const onInfo = opts.onInfo || (() => {});
    const onAutoDone = opts.onAutoDone || null;
    const onStep = opts.onStep || (() => {});  // alt mesaj alanı: o anda gereken tek yönlendirme
    const data = makeInitialData(q, opts.alreadyDone);
    const ui = { selectedChip: null, selectedSlot: null, wsStart: null, wsCurrent: [], hold: false, flash: '' };

    const root = document.createElement('div');
    root.className = 'fex-root';
    container.innerHTML = '';
    container.appendChild(root);
    // Kontrol sonrası sonuç/ipucu mesajı, öğrenci yeniden dokunana kadar alt alanda kalır
    root.addEventListener('pointerdown', () => { ui.hold = false; }, true);
    root.addEventListener('keydown', () => { ui.hold = false; }, true);

    function isReady() {
      if (data.done) return false;
      if (q.type === 'fen-sort') return !ui.selectedChip && q.items.every(it => data.placements[it.key] !== undefined);  // yuvada kart varken kontrol edilmez
      if (q.type === 'fen-remote') return Object.values(data.picked).some(Boolean);
      if (q.type === 'fen-wordsearch') return data.foundWords.length === q.words.length;
      return q.items.every(it => data.placements[it.key] !== undefined);
    }

    function placeVal(val, slotKey) {
      if (data.locked[slotKey] || data.done) return;
      Object.keys(data.placements).forEach(k => {
        if (!data.locked[k] && data.placements[k] === val) delete data.placements[k];
      });
      data.placements[slotKey] = val;
      ui.selectedChip = null;
      ui.selectedSlot = null;
      if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
      render();
    }

    function bindStandardMatching() {
      root.querySelectorAll('[data-chip]').forEach(el => {
        const val = el.dataset.chip;
        el.addEventListener('click', () => {
          if (data.done) return;
          if (ui.selectedSlot && !data.locked[ui.selectedSlot]) {
            placeVal(val, ui.selectedSlot);
            return;
          }
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          ui.selectedChip = ui.selectedChip === val ? null : val;
          render();
        });
      });

      root.querySelectorAll('[data-slot]').forEach(el => {
        const key = el.dataset.slot;
        el.addEventListener('click', () => {
          if (data.locked[key] || data.done) return;
          if (ui.selectedChip) { placeVal(ui.selectedChip, key); return; }
          if (data.placements[key] !== undefined) {
            delete data.placements[key];
            ui.selectedSlot = null;
            if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
            render();
            return;
          }
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          ui.selectedSlot = ui.selectedSlot === key ? null : key;
          render();
        });
      });
    }

    // ==== SAYFA 1: Kart ayırma makinesi ====
    // Kart alttaki tepsiden seçilir -> üst yuvaya çıkar (ışık yanar) -> karar düğmesiyle ilgili rafın ilk boş yerine iner.
    // Raftaki karta yeniden dokununca kart yuvaya geri çıkar; böylece diğer tarafa taşınabilir. Her kart ekranda tek yerde görünür.
    function renderSort() {
      data.order = data.order || {};
      const sel = ui.selectedChip && q.items.find(it => it.key === ui.selectedChip) || null;
      const shelf = cat => q.items
        .filter(it => data.placements[it.key] === cat && it.key !== ui.selectedChip)
        .sort((a, b) => (data.order[a.key] || 0) - (data.order[b.key] || 0));
      const card = (it, attr) => `<button type="button" class="mc-card ${data.locked[it.key] ? 'is-locked' : ''}" ${attr}="${esc(it.key)}" ${data.locked[it.key] || data.done ? 'disabled' : ''}><span>${esc(it.label)}</span></button>`;
      const shelfHtml = cat => {
        const list = shelf(cat);
        let h = '';
        for (let i = 0; i < 8; i++) h += list[i] ? card(list[i], 'data-placed-sort') : '<span class="mc-cell" aria-hidden="true"></span>';
        return h;
      };
      // Tepsideki kartlar sabit yerlerinde durur; kart başka yerdeyken yerinde boş girinti kalır
      const trayHtml = q.items.map(it => (!data.placements[it.key] && it.key !== ui.selectedChip)
        ? card(it, 'data-sort-chip') : '<span class="mc-cell" aria-hidden="true"></span>').join('');
      const dis = sel && !data.done ? '' : 'disabled';

      root.innerHTML = `
        <div class="p1-wrap is-machine">
          <div class="mc-stage">
            <div class="mc-device">
              <i class="mc-floor" aria-hidden="true"><b class="is-body"></b><b class="is-foot-l"></b><b class="is-foot-r"></b><b class="is-tray"></b></i>
              <img class="mc-bg" src="${esc(q.machine || '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p1-makine.png')}" alt="" draggable="false">
              <div class="mc-slot ${sel ? 'is-lit' : ''}" aria-live="polite">
                ${sel ? `<button type="button" class="mc-card is-up" data-mc-up="${esc(sel.key)}" aria-label="${esc(sel.label)} kartını geri bırak"><span>${esc(sel.label)}</span></button>` : ''}
              </div>
              <button type="button" class="mc-btn is-yes" data-mc-go="yes" ${dis}><b aria-hidden="true">✓</b><span>Bilimsel Bilgiye<br>Ulaşma Yolu</span></button>
              <button type="button" class="mc-btn is-no" data-mc-go="no" ${dis}><b aria-hidden="true">✕</b><span>Bilimsel<br>Yol Değil</span></button>
              <div class="mc-shelf is-yes" aria-label="Bilimsel bilgiye ulaşma yolu rafı">${shelfHtml('yes')}</div>
              <div class="mc-shelf is-no" aria-label="Bilimsel yol değil rafı">${shelfHtml('no')}</div>
              <div class="mc-tray" aria-label="Kartlar">${trayHtml}</div>
            </div>
          </div>
        </div>`;

      const pick = k => {
        if (data.done || data.locked[k]) return;
        if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
        ui.selectedChip = ui.selectedChip === k ? null : k;
        render();
      };
      root.querySelectorAll('[data-sort-chip]').forEach(el => el.addEventListener('click', () => pick(el.dataset.sortChip)));
      root.querySelectorAll('[data-placed-sort]').forEach(el => el.addEventListener('click', () => pick(el.dataset.placedSort)));
      root.querySelectorAll('[data-mc-up]').forEach(el => el.addEventListener('click', () => pick(el.dataset.mcUp)));
      root.querySelectorAll('[data-mc-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = ui.selectedChip;
          if (!k || data.done || data.locked[k]) return;
          data.placements[k] = btn.dataset.mcGo;
          data.seq = (data.seq || 0) + 1;
          data.order[k] = data.seq;
          ui.selectedChip = null;
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          render();
        });
      });
    }

    // ==== SAYFA 2: Araştırma masası ====
    // Karakterler kaidelerde durur. Karaktere dokununca kaidesi parlar ve ne yaptığı bilgi panelinde okunur.
    // Alttaki raftan rozet seçilince seçili karakterin plakasına takılır (önce rozet, sonra karakter de olur).
    // Takılı rozete dokununca rozet rafa döner. Her rozet ekranda tek yerde görünür.
    function renderKids() {
      const used = new Set(Object.values(data.placements));
      const dimDecoys = data.wrongCount >= 2;
      const view = ui.selectedSlot || ui.view || null;
      const viewIt = view && q.items.find(it => it.key === view);
      const colsHtml = q.items.map((it, n) => {
        const val = data.placements[it.key];
        const locked = !!data.locked[it.key];
        const on = view === it.key;
        const badge = val
          ? `<button type="button" class="kd-badge is-on ${locked ? 'is-locked' : ''}" data-slot="${esc(it.key)}" data-kd-badge="${esc(it.key)}" ${locked || data.done ? 'disabled' : ''}>${esc(val)}</button>`
          : `<button type="button" class="kd-badge is-empty ${ui.selectedChip ? 'is-target' : ''}" data-slot="${esc(it.key)}" data-kd-kid="${esc(it.key)}" aria-label="${esc(it.name)} rozet yuvası"></button>`;
        return `
          <div class="kd-col ${on ? 'is-on' : ''}" style="--x:${[15.1, 37.9, 60.7, 84.3][n] ?? (15 + n * 23)}%">
            <button type="button" class="kd-kid" data-kd-kid="${esc(it.key)}" aria-label="${esc(it.name)}: ne yaptığını oku">
              <img src="${esc(it.img)}" alt="" draggable="false">
            </button>
            <i class="kd-ped" aria-hidden="true"></i>
            <button type="button" class="kd-name" data-kd-kid="${esc(it.key)}">${esc(it.name)}</button>
            <i class="kd-led" aria-hidden="true"></i>
            ${badge}
            <i class="kd-wire" aria-hidden="true"></i>
          </div>`;
      }).join('');
      const trayHtml = q.options.map(opt => {
        if (used.has(opt)) return '<span class="kd-cell" aria-hidden="true"></span>';
        const isSel = ui.selectedChip === opt;
        const isDim = dimDecoys && (q.decoys || []).includes(opt);
        return `<button type="button" class="kd-chip ${isSel ? 'is-selected' : ''} ${isDim ? 'is-dim' : ''}" data-kd-chip="${esc(opt)}" ${data.done ? 'disabled' : ''}>${esc(opt)}</button>`;
      }).join('');
      const panelHtml = viewIt
        ? `<b>${esc(viewIt.name)}</b><span>${esc(viewIt.speech)}</span>`
        : '';  // karakter seçilmeden panel boş kalır (yönlendirme alt mesaj alanında)

      root.innerHTML = `
        <div class="p2-wrap is-desk">
          <div class="kd-stage">
            <div class="kd-device">
              <i class="kd-floor" aria-hidden="true"></i>
              <img class="kd-bg" src="${esc(q.desk || '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p2-masa.png')}" alt="" draggable="false">
              ${colsHtml}
              <div class="kd-panel" aria-live="polite">${panelHtml}</div>
              <div class="kd-tray" aria-label="Rozetler">${trayHtml}</div>
            </div>
          </div>
        </div>`;

      const tap = () => { if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap(); };
      const place = (opt, key) => {
        if (data.locked[key] || data.done) return;
        Object.keys(data.placements).forEach(k => { if (!data.locked[k] && data.placements[k] === opt) delete data.placements[k]; });
        data.placements[key] = opt;
        ui.selectedChip = null; ui.selectedSlot = null; ui.view = key;
        tap(); render();
      };
      root.querySelectorAll('[data-kd-kid]').forEach(el => el.addEventListener('click', () => {
        const k = el.dataset.kdKid;
        if (data.done) { ui.view = k; render(); return; }
        if (ui.selectedChip && !data.locked[k]) { place(ui.selectedChip, k); return; }
        ui.selectedSlot = ui.selectedSlot === k ? null : k; ui.view = k;
        tap(); render();
      }));
      root.querySelectorAll('[data-kd-badge]').forEach(el => el.addEventListener('click', () => {
        const k = el.dataset.kdBadge;
        if (data.locked[k] || data.done) return;
        delete data.placements[k];
        ui.selectedSlot = k; ui.view = k;
        tap(); render();
      }));
      root.querySelectorAll('[data-kd-chip]').forEach(el => el.addEventListener('click', () => {
        const opt = el.dataset.kdChip;
        if (data.done) return;
        if (ui.selectedSlot && !data.locked[ui.selectedSlot]) { place(opt, ui.selectedSlot); return; }
        ui.selectedChip = ui.selectedChip === opt ? null : opt;
        tap(); render();
      }));
    }

    // ==== SAYFA 3: Sema'nın araştırma planı (dijital defter) ====
    // Sol sayfadaki karta dokununca kart sağdaki plana geçer; plandaki karttaki geri al düğmesi kartı soldaki eski yerine döndürür.
    // Kontrolden önce kartlar nötrdür; plandaki sıra puanı etkilemez.
    function renderRemote() {
      data.order = data.order || {};
      const card = (it, side) => {
        const locked = !!data.locked[it.key];
        if (side === 'left') return `<button type="button" class="nb-card" data-nb-add="${esc(it.key)}" ${data.done ? 'disabled' : ''}><span>${esc(it.text)}</span></button>`;
        return `<div class="nb-card is-plan ${locked ? 'is-locked' : ''}" data-remote="${esc(it.key)}">
            <span>${esc(it.text)}</span>
            ${locked || data.done ? '' : `<button type="button" class="nb-undo" data-nb-undo="${esc(it.key)}" aria-label="Kartı geri al" title="Geri al"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7H4V2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 7.2A8 8 0 1 1 6 17.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`}
          </div>`;
      };
      const left = q.items.filter(it => !data.picked[it.key]);
      const plan = q.items.filter(it => data.picked[it.key]).sort((a, b) => (data.order[a.key] || 0) - (data.order[b.key] || 0));

      root.innerHTML = `
        <div class="p3-wrap is-notebook">
          <div class="nb-stage">
            <img class="nb-sema" src="${esc(q.img)}" alt="Sema laboratuvar önlüğüyle" draggable="false">
            <div class="nb-book">
              <img class="nb-bg" src="${esc(q.notebook || '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p3-defter.png')}" alt="" draggable="false">
              <h3 class="nb-head is-left">${esc(q.leftTitle || 'Davranış kartları')}</h3>
              <h3 class="nb-head is-right">${esc(q.rightTitle || 'Sema’nın planı')}</h3>
              <div class="nb-page is-left">${left.map(it => card(it, 'left')).join('')}</div>
              <div class="nb-page is-right" aria-live="polite">${plan.map(it => card(it, 'right')).join('')}</div>
            </div>
          </div>
        </div>`;

      const tap = () => { if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap(); };
      root.querySelectorAll('[data-nb-add]').forEach(btn => btn.addEventListener('click', () => {
        const k = btn.dataset.nbAdd;
        if (data.done || data.locked[k]) return;
        data.picked[k] = true;
        data.seq = (data.seq || 0) + 1; data.order[k] = data.seq;
        tap(); render();
      }));
      root.querySelectorAll('[data-nb-undo]').forEach(btn => btn.addEventListener('click', () => {
        const k = btn.dataset.nbUndo;
        if (data.done || data.locked[k]) return;
        data.picked[k] = false;
        tap(); render();
      }));
    }

    const JIGSAW_PATH = 'M 44,9 Q 74,4 106,8 C 116,9 116,14 112,18 C 108,23 116,28 132,28 C 148,28 156,23 152,18 C 148,14 148,9 158,8 Q 190,4 220,9 Q 227,10 225,18 Q 221,31 224,39 C 226,43 231,42 236,37 C 245,28 259,36 259,53 C 259,70 245,78 236,69 C 231,64 226,63 224,67 Q 221,75 225,88 Q 227,96 220,97 Q 190,102 158,98 C 148,97 148,92 152,88 C 156,83 148,78 132,78 C 116,78 108,83 112,88 C 116,92 116,97 106,98 Q 74,102 44,97 Q 37,96 39,88 Q 43,75 40,67 C 38,63 33,64 28,69 C 19,78 5,70 5,53 C 5,36 19,28 28,37 C 33,42 38,43 40,39 Q 43,31 39,18 Q 37,10 44,9 Z';

    // 4/7 yapboz parçaları Flow'da 3D çizildi: sarı (raf/yerleşmiş), mavi (seçili), yeşil (doğru), lila (boş yuva) aynı siluette
    const JIGSAW_IMG = { shadow: 'p4-yuva.png', gold: 'p4-parca-sari.png', filled: 'p4-parca-sari.png', selected: 'p4-parca-mavi.png', locked: 'p4-parca-yesil.png' };
    function jigsawSvg(variant) {
      if (JIGSAW_IMG[variant]) return `<img class="jigsaw-img is-${variant}" src="/kampus/assets/alistirma/fen3-bilimsel-bilgi/${JIGSAW_IMG[variant]}?v=1" alt="" draggable="false">`;
      return `<svg class="jigsaw-svg is-${variant}" viewBox="0 0 264 106" aria-hidden="true" focusable="false"><path class="jigsaw-shape" d="${JIGSAW_PATH}"/></svg>`;
    }

    function renderPuzzle() {
      const used = new Set(Object.values(data.placements));
      const dimDecoys = data.wrongCount >= 2;
      const rowsHtml = q.items.map(it => {
        const val = data.placements[it.key];
        const locked = !!data.locked[it.key];
        const isTarget = !locked && (ui.selectedSlot === it.key || (ui.selectedChip && !val));
        const variant = locked ? 'locked' : val ? 'filled' : 'shadow';
        const cls = ['p4-slot', val ? 'is-filled' : 'is-shadow', locked ? 'is-locked' : '', isTarget ? 'is-target' : ''].filter(Boolean).join(' ');
        const inner = `${jigsawSvg(variant)}${val ? `<span class="jigsaw-lbl">${esc(val)}</span>` : ''}`;
        const slotEl = locked
          ? `<div class="${cls}" data-slot="${esc(it.key)}" aria-label="${esc(val)}">${inner}</div>`
          : `<button type="button" class="${cls}" data-slot="${esc(it.key)}" aria-label="${esc(val || 'Boş yapboz yuvası')}">${inner}</button>`;
        return `
          <div class="p4-row ${locked ? 'is-done' : ''}">
            <span class="p4-num">${it.num}</span>
            <div class="p4-sent"><span>${esc(it.before)}</span>${slotEl}<span>${esc(it.after)}</span></div>
          </div>`;
      }).join('');

      const dockHtml = q.options.map(opt => {
        const isUsed = used.has(opt);
        const isSel = ui.selectedChip === opt && !isUsed;
        const isDim = dimDecoys && !isUsed && (q.decoys || []).includes(opt);
        const variant = isSel ? 'selected' : 'gold';
        const cls = ['jigsaw', isUsed ? 'is-used' : '', isSel ? 'is-selected' : '', isDim ? 'is-dim' : ''].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-chip="${esc(opt)}" ${isUsed ? 'disabled' : ''}>${jigsawSvg(variant)}<span class="jigsaw-lbl">${esc(opt)}</span></button>`;
      }).join('');

      root.innerHTML = `
        <div class="p4-wrap">
          <svg class="p4-svg-defs" width="0" height="0" aria-hidden="true">
            <defs>
              <linearGradient id="p4g-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FFF5D2"/>
                <stop offset="100%" stop-color="#F6D886"/>
              </linearGradient>
              <linearGradient id="p4g-blue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#6A7DF0"/>
                <stop offset="100%" stop-color="#485ACE"/>
              </linearGradient>
              <linearGradient id="p4g-green" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#27A773"/>
                <stop offset="100%" stop-color="#1B8357"/>
              </linearGradient>
              <linearGradient id="p4g-shadow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#E5E0F7"/>
                <stop offset="100%" stop-color="#EFEBF9"/>
              </linearGradient>
            </defs>
          </svg>
          <div class="p4-rows">${rowsHtml}</div>
          <div class="p4-puzzle-dock">${dockHtml}</div>
        </div>`;

      // Tıkla-tut / tıkla-bırak + akıcı sürükle-bırak
      let suppressClick = false;
      root.querySelectorAll('[data-chip]').forEach(el => {
        const val = el.dataset.chip;
        el.addEventListener('pointerdown', ev => {
          if (data.done || el.disabled) return;
          if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
          const startX = ev.clientX, startY = ev.clientY;
          let dragging = false, ghost = null, overSlot = null;

          function clearOver() {
            if (overSlot) { overSlot.classList.remove('is-over'); overSlot = null; }
          }
          function onMove(me) {
            if (!dragging && Math.hypot(me.clientX - startX, me.clientY - startY) > 7) {
              dragging = true;
              ghost = document.createElement('div');
              ghost.className = 'fex-jigsaw-ghost';
              ghost.innerHTML = `${jigsawSvg('selected')}<span class="jigsaw-lbl">${esc(val)}</span>`;
              document.body.appendChild(ghost);
              el.classList.add('is-dragging');
            }
            if (!dragging) return;
            ghost.style.left = me.clientX + 'px';
            ghost.style.top = me.clientY + 'px';
            const hit = document.elementFromPoint(me.clientX, me.clientY);
            const slot = hit ? hit.closest('[data-slot]') : null;
            const validSlot = slot && !data.locked[slot.dataset.slot] ? slot : null;
            if (validSlot !== overSlot) {
              clearOver();
              overSlot = validSlot;
              if (overSlot) overSlot.classList.add('is-over');
            }
          }
          function onUp() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            el.classList.remove('is-dragging');
            if (ghost) ghost.remove();
            const targetKey = overSlot ? overSlot.dataset.slot : null;
            clearOver();
            if (dragging) {
              suppressClick = true;
              setTimeout(() => { suppressClick = false; }, 60);
              if (targetKey && !data.locked[targetKey]) {
                placeVal(val, targetKey);
              }
            }
          }
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });

        el.addEventListener('click', () => {
          if (suppressClick || data.done || el.disabled) return;
          if (ui.selectedSlot && !data.locked[ui.selectedSlot]) {
            placeVal(val, ui.selectedSlot);
            return;
          }
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          ui.selectedChip = ui.selectedChip === val ? null : val;
          render();
        });
      });

      root.querySelectorAll('[data-slot]').forEach(el => {
        const key = el.dataset.slot;
        el.addEventListener('click', () => {
          if (data.locked[key] || data.done) return;
          if (ui.selectedChip) { placeVal(ui.selectedChip, key); return; }
          if (data.placements[key] !== undefined) {
            delete data.placements[key];
            ui.selectedSlot = null;
            if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
            render();
            return;
          }
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          ui.selectedSlot = ui.selectedSlot === key ? null : key;
          render();
        });
      });
    }

    function renderEfe() {
      const used = new Set(Object.values(data.placements));
      const dimDecoys = data.wrongCount >= 2;
      const flowHtml = q.items.map((it, idx) => {
        const val = data.placements[it.key];
        const locked = !!data.locked[it.key];
        const isTarget = !locked && (ui.selectedSlot === it.key || (ui.selectedChip && !val));
        const cls = ['drop-slot', val ? 'is-filled' : '', locked ? 'is-locked' : '', isTarget ? 'is-target' : ''].filter(Boolean).join(' ');
        const slotEl = locked
          ? `<div class="${cls}" data-slot="${esc(it.key)}"><span>${esc(val)}</span></div>`
          : `<button type="button" class="${cls}" data-slot="${esc(it.key)}" aria-label="${esc(val || 'Boş kavram yuvası')}"><span>${esc(val || '')}</span></button>`;
        return `
          <div class="p5-node ${locked ? 'is-done' : ''}">
            <span class="p5-step-badge">${it.num}</span>
            <p class="p5-node-txt">${esc(it.text)}</p>
            ${slotEl}
          </div>
`;
      }).join('');

      const dockHtml = q.options.map(opt => {
        const isUsed = used.has(opt);
        const isSel = ui.selectedChip === opt && !isUsed;
        const isDim = dimDecoys && !isUsed && (q.decoys || []).includes(opt);
        const cls = ['tile', isUsed ? 'is-used' : '', isSel ? 'is-selected' : '', isDim ? 'is-dim' : ''].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-chip="${esc(opt)}">${esc(opt)}</button>`;
      }).join('');

      root.innerHTML = `
        <div class="p5-wrap">
          <aside class="p5-card">
            <div class="p5-img"><img src="${esc(q.img)}" alt="${esc(q.imgAlt || 'Top çim ve sert zeminde zıplıyor')}" draggable="false"></div>
            <div class="p5-head-txt">
              <h2>${esc(q.cardTitle || 'Top Araştırması')}</h2>
            </div>
            <div class="p5-measures">
              <div class="p5-pill">Çim zemin<b>35 cm</b></div>
              <div class="p5-pill is-hard">Sert zemin<b>85 cm</b></div>
            </div>
          </aside>
          <div class="p5-right">
            <div class="p5-flow">${flowHtml}</div>
            <div class="p5-dock">${dockHtml}</div>
          </div>
        </div>`;
      bindStandardMatching();
    }

    function lineCells(r0, c0, r1, c1) {
      if (r0 === r1) {
        const arr = [];
        for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) arr.push([r0, c]);
        return arr;
      }
      if (c0 === c1) {
        const arr = [];
        for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) arr.push([r, c0]);
        return arr;
      }
      return [[r0, c0]];
    }

    function tryCommitWord(cells) {
      if (!cells.length) return false;
      const sig = cells.map(([r, c]) => `${r},${c}`).join('|');
      const match = q.words.find(w => {
        if (data.foundWords.includes(w.word)) return false;
        const ws = w.cells.map(([r, c]) => `${r},${c}`).join('|');
        const wr = [...w.cells].reverse().map(([r, c]) => `${r},${c}`).join('|');
        return sig === ws || sig === wr;
      });
      if (match) {
        data.foundWords.push(match.word);
        if (data.foundWords.length === q.words.length) {
          data.done = true;
          if (onAutoDone) {
            onAutoDone({ ok: true, praise: q.praise });
          } else {
            if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.correct();
            /* bitiş mesajı alt alanda adım mesajı olarak gösterilir */
          }
        } else if (typeof UI !== 'undefined' && UI.sfx) {
          UI.sfx.correct();
        }
        return true;
      }
      return false;
    }

    function renderWordSearch() {
      const foundSet = new Set();
      q.words.forEach(w => {
        if (data.foundWords.includes(w.word)) w.cells.forEach(([r, c]) => foundSet.add(`${r},${c}`));
      });
      const allFound = data.foundWords.length === q.words.length;
      const secretSet = new Set(q.secretCoords.map(([r, c]) => `${r},${c}`));
      const selSet = new Set(ui.wsCurrent.map(([r, c]) => `${r},${c}`));

      let cellsHtml = '';
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const key = `${r},${c}`;
          const isLane = ui.wsStart && !selSet.has(key) && (ui.wsStart[0] === r || ui.wsStart[1] === c);
          const cls = [
            'ws-cell',
            foundSet.has(key) ? 'is-found' : '',
            allFound && secretSet.has(key) ? 'is-secret' : '',
            isLane && !foundSet.has(key) ? 'is-lane' : '',
            selSet.has(key) ? 'is-sel' : ''
          ].filter(Boolean).join(' ');
          cellsHtml += `<button type="button" class="${cls}" data-r="${r}" data-c="${c}">${esc(q.grid[r][c])}</button>`;
        }
      }
      const tagsHtml = q.words.map(w => {
        const ok = data.foundWords.includes(w.word);
        return `<li class="ws-item ${ok ? 'is-found' : ''}"><span>${esc(w.word)}</span><i class="ws-check" aria-hidden="true">${ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</i></li>`;
      }).join('');
      const progHtml = q.words.map((w, i) => `<i class="${i < data.foundWords.length ? 'is-on' : ''}"></i>`).join('');
      // Şifre iki kelime: ilk kelime şeridin ortasındaki çıkıntının soluna, ikincisi sağına dizilir
      const slot = ([r, c]) => `<span class="s-slot ${allFound ? 'is-open' : ''}">${esc(allFound ? q.grid[r][c] : '')}</span>`;
      const split = q.secretSplit || q.secretCoords.length;
      const secretHtml = `<span class="s-group is-left">${q.secretCoords.slice(0, split).map(slot).join('')}</span>`
        + `<span class="s-gap" aria-hidden="true"></span>`
        + `<span class="s-group is-right">${q.secretCoords.slice(split).map(slot).join('')}</span>`;

      // Bulmaca cihazı: gövde görseli (p6-cihaz.png) üstüne ızgara, ekran listesi ve şifre şeridi yerleşir
      root.innerHTML = `
        <div class="p6-wrap is-device">
          <div class="ws-device">
            <img class="ws-dev-bg" src="${esc(q.device || '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p6-cihaz.png')}" alt="" draggable="false">
            <div class="ws-grid-area"><div class="ws-grid">${cellsHtml}</div></div>
            <section class="ws-screen" aria-label="Aranacak kelimeler">
              <div class="ws-screen-head">
                <h3>Aranacak kelimeler</h3>
                <div class="ws-prog" aria-label="${data.foundWords.length} / ${q.words.length} bulundu">${progHtml}</div>
              </div>
              <ul class="ws-list">${tagsHtml}</ul>
            </section>
            <section class="ws-bar">
              <h3 class="ws-bar-title"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>Gizli şifre</h3>
              <span class="ws-bar-div" aria-hidden="true"></span>
              <div class="secret-letters">${secretHtml}</div>
            </section>
          </div>
        </div>`;

      root.querySelectorAll('.ws-cell').forEach(cell => {
        cell.addEventListener('click', () => {
          if (data.done) return;
          const rc = [+cell.dataset.r, +cell.dataset.c];
          if (ui.wsStart && ui.wsStart[0] === rc[0] && ui.wsStart[1] === rc[1]) {
            ui.wsStart = null; ui.wsCurrent = []; render(); return;
          }
          if (ui.wsStart && (ui.wsStart[0] === rc[0] || ui.wsStart[1] === rc[1])) {
            const cells = lineCells(ui.wsStart[0], ui.wsStart[1], rc[0], rc[1]);
            const ok = tryCommitWord(cells);
            ui.wsStart = null; ui.wsCurrent = []; render();
            if (!ok) { ui.flash = 'Bu aralık listedeki bir kavramı oluşturmuyor. Başka bir harften deneyelim.'; render(); }
            return;
          }
          if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
          ui.wsStart = rc; ui.wsCurrent = [rc]; render();
        });
      });
    }

    /* ==== SAYFA 7: Çerçevesiz Doğru / Yanlış Roket (Sürükle-Bırak + Tıkla-Tut/Tıkla-Bırak) ==== */
    function renderRocketTF() {
      const imgs = q.images || {};
      const rowsHtml = q.items.map(it => {
        const val = data.placements[it.key]; // 'D' | 'Y' | undefined
        const locked = !!data.locked[it.key];
        const rowCls = [
          'p7-row',
          val === 'D' ? 'is-filled-d' : val === 'Y' ? 'is-filled-y' : '',
          locked ? 'is-locked' : ''
        ].filter(Boolean).join(' ');
        const src = val === 'D' ? imgs.d : val === 'Y' ? imgs.y : imgs.shadow;
        const letter = val || '?';
        const lCls = val === 'D' ? 'is-d' : val === 'Y' ? 'is-y' : 'is-q';
        return `
          <div class="${rowCls}" data-tf-row="${esc(it.key)}" role="button" tabindex="${locked ? '-1' : '0'}"${val && !locked ? ' title="Geri almak için rokete dokunalım"' : ''}>
            <div class="rk-box ${val ? '' : 'is-shadow'}">
              <img src="${esc(src)}" alt="${val ? (val === 'D' ? 'Doğru roketi' : 'Yanlış roketi') : 'Roket gölgesi'}" draggable="false">
              <span class="rk-letter ${lCls}">${letter}</span>
            </div>
            <p class="p7-text">${esc(it.text)}</p>
          </div>`;
      }).join('');

      root.innerHTML = `
        <div class="p7-wrap">
          <div class="p7-list">${rowsHtml}</div>
          <aside class="p7-side">
            <div class="p7-tokens">
              <button type="button" class="p7-token is-d ${ui.selectedChip === 'D' ? 'is-selected' : ''}" data-rk-token="D" aria-label="Doğru (D) roketi">
                <div class="rk-box">
                  <img src="${esc(imgs.d)}" alt="Doğru roketi" draggable="false">
                  <span class="rk-letter is-d">D</span>
                </div>
                <span class="p7-token-lbl">Doğru</span>
              </button>
              <button type="button" class="p7-token is-y ${ui.selectedChip === 'Y' ? 'is-selected' : ''}" data-rk-token="Y" aria-label="Yanlış (Y) roketi">
                <div class="rk-box">
                  <img src="${esc(imgs.y)}" alt="Yanlış roketi" draggable="false">
                  <span class="rk-letter is-y">Y</span>
                </div>
                <span class="p7-token-lbl">Yanlış</span>
              </button>
            </div>
            <div class="p7-guide">
              <img src="${esc(imgs.guide)}" alt="Havada süzülen astronot" draggable="false">
            </div>
          </aside>
        </div>`;

      // Satıra tıkla-bırak (seçili roketi yerleştir veya kilitsiz roketi kaldır)
      root.querySelectorAll('[data-tf-row]').forEach(row => {
        const key = row.dataset.tfRow;
        row.addEventListener('click', e => {
          if (data.done || data.locked[key]) return;
          // Yerleştirilmiş rokete dokunmak (ya da aynı roket seçiliyken satıra dokunmak) roketi geri alır
          const onPlaced = data.placements[key] && (e.target.closest('.rk-box') || !ui.selectedChip || ui.selectedChip === data.placements[key]);
          if (!onPlaced && ui.selectedChip) {
            data.placements[key] = ui.selectedChip;
            ui.selectedChip = null;  // yerleştirince seçim kapanır; bir sonraki dokunuş geri alabilir
            if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
            render();
            return;
          }
          if (data.placements[key]) {
            delete data.placements[key];
            if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
            render();
          }
        });
      });

      // Sağdaki D / Y roketleri: hem Sürükle-Bırak hem Tıkla-Tut!
      root.querySelectorAll('[data-rk-token]').forEach(tok => {
        const val = tok.dataset.rkToken;
        tok.addEventListener('pointerdown', e => {
          if (data.done || e.button > 0) return;
          e.preventDefault();
          const startX = e.clientX, startY = e.clientY;
          let dragged = false, ghost = null, hoveredRow = null;

          const clearHover = () => { if (hoveredRow) { hoveredRow.classList.remove('is-over'); hoveredRow = null; } };
          const onMove = ev => {
            const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
            if (!dragged && dist > 8) {
              dragged = true;
              ghost = document.createElement('div');
              ghost.className = 'fex-drag-ghost';
              ghost.innerHTML = `<img src="${esc(val === 'D' ? imgs.d : imgs.y)}" alt=""><span class="${val === 'D' ? 'is-d' : 'is-y'}">${val}</span>`;
              document.body.appendChild(ghost);
            }
            if (!dragged || !ghost) return;
            ghost.style.left = ev.clientX + 'px';
            ghost.style.top = ev.clientY + 'px';
            const hit = document.elementFromPoint(ev.clientX, ev.clientY);
            const row = hit && hit.closest('[data-tf-row]');
            if (row !== hoveredRow) {
              clearHover();
              if (row && !data.locked[row.dataset.tfRow]) {
                hoveredRow = row;
                hoveredRow.classList.add('is-over');
              }
            }
          };
          const onUp = ev => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            if (ghost) ghost.remove();
            if (dragged) {
              const target = hoveredRow;
              clearHover();
              if (target && !data.locked[target.dataset.tfRow]) {
                data.placements[target.dataset.tfRow] = val;
                ui.selectedChip = null;
                if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
                render();
              }
            } else {
              // Tıkla-tut modu (akıllı tahta dostu)
              if (typeof UI !== 'undefined' && UI.sfx) UI.sfx.tap();
              ui.selectedChip = ui.selectedChip === val ? null : val;
              render();
            }
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });
      });
    }

    function render() {
      if (q.type === 'fen-sort') renderSort();
      else if (q.type === 'fen-kids') renderKids();
      else if (q.type === 'fen-remote') renderRemote();
      else if (q.type === 'fen-puzzle') renderPuzzle();
      else if (q.type === 'fen-efe') renderEfe();
      else if (q.type === 'fen-wordsearch') renderWordSearch();
      else if (q.type === 'fen-rocket-tf') renderRocketTF();
      onReady(isReady());
      if (!ui.hold) { const m = stepMessage(); if (m) onStep(m); }
    }

    // ---- Alt mesaj alanı: etkinliğin o anki durumuna göre tek yönlendirme (içerikte q.steps ile değiştirilebilir) ----
    function stepMessage() {
      if (data.done) return '';
      if (ui.flash) { const f = ui.flash; ui.flash = ''; return f; }
      const S = q.steps || {};
      const ready = S.ready || 'Hepsini yerleştirdik. Hazırsak “Kontrol et” düğmesine basalım.';
      const placedCount = q.items ? q.items.filter(it => data.placements[it.key] !== undefined).length : 0;
      switch (q.type) {
        case 'fen-sort':
          if (ui.selectedChip) return S.selected || 'Bu kart bilimsel bilgiye ulaşmanın bir yolu mu? Uygun düğmeye basalım.';
          if (isReady()) return ready;
          return placedCount ? (S.next || 'Sıradaki kartı seçelim. Raftaki bir karta dokunarak onu diğer tarafa taşıyabiliriz.') : (S.start || 'Başlamak için bir kart seçelim.');
        case 'fen-kids': {
          const who = ui.selectedSlot && q.items.find(it => it.key === ui.selectedSlot);
          if (ui.selectedChip) return S.selected || 'Şimdi bu rozetin sahibine dokunalım.';
          if (who) return (S.slot || '{ad} ne yapıyor? Okuyalım ve kullandığı yöntemin rozetini alttan seçelim.').replace('{ad}', who.name);
          if (isReady()) return ready;
          return placedCount ? (S.next || 'Sıradaki karaktere dokunalım.') : (S.start || 'Bir karaktere dokunalım ve ne yaptığını okuyalım.');
        }
        case 'fen-puzzle':
        case 'fen-efe':
          if (ui.selectedChip) return S.selected || 'Şimdi bu kavramın uyduğu kutuya dokunalım.';
          if (ui.selectedSlot) return S.slot || 'Şimdi bu kutuya uyan kavramı seçelim.';
          if (isReady()) return ready;
          return placedCount ? (S.next || 'Sıradaki kutu için uygun kavramı seçelim.') : (S.start || 'Bir kavram seçip uygun kutuya yerleştirelim.');
        case 'fen-remote':
          return Object.values(data.picked).some(Boolean)
            ? (S.next || 'Uygun olan başka davranış var mı? Hazırsak “Kontrol et” düğmesine basalım.')
            : (S.start || 'Uygun bulduğumuz davranışların tuşlarına basalım.');
        case 'fen-wordsearch':
          if (data.foundWords.length === q.words.length) return S.ready || 'Gizli şifre açıldı! Şimdi “Kontrol et” düğmesine basalım.';
          if (ui.wsStart) return S.selected || 'Şimdi aynı kelimenin son harfine dokunalım.';
          return data.foundWords.length ? (S.next || 'Harika! Sıradaki kelimeyi arayalım.') : (S.start || 'Bir kelimenin ilk harfine dokunalım.');
        case 'fen-rocket-tf':
          if (ui.selectedChip) return S.selected || 'Şimdi bu roketi uygun cümlenin başındaki rokete bırakalım.';
          if (isReady()) return ready;
          return placedCount ? (S.next || 'Sıradaki cümleyi okuyalım. Yanlış koyduğumuz bir rokete dokunarak onu geri alabiliriz.') : (S.start || 'Bir cümleyi okuyalım, sonra D ya da Y roketini cümlenin başına taşıyalım.');
        default:
          return isReady() ? ready : '';
      }
    }

    function check() {
      if (!isReady()) return { ok: false, noop: true };
      ui.hold = true;

      if (q.type === 'fen-wordsearch') {
        data.done = true;
        render();
        return { ok: true, praise: q.praise };
      }

      if (q.type === 'fen-sort') {
        const wrong = [];
        q.items.forEach(it => {
          if (data.locked[it.key]) return;
          if (data.placements[it.key] === it.cat) data.locked[it.key] = true;
          else wrong.push(it.key);
        });
        if (!wrong.length) { data.done = true; render(); return { ok: true, praise: q.praise }; }
        data.wrongCount++;
        const hint = q.hints[Math.min(data.wrongCount - 1, q.hints.length - 1)];
        wrong.forEach(k => { const el = root.querySelector(`[data-placed-sort="${k}"]`); if (el) el.classList.add('is-wrong'); });
        onReady(false);
        setTimeout(() => { wrong.forEach(k => delete data.placements[k]); render(); }, 460);
        return { ok: false, hint };
      }

      if (q.type === 'fen-remote') {
        const wrongPicked = [];
        let missing = false;
        q.items.forEach(it => {
          const p = !!data.picked[it.key];
          if (it.correct && p) data.locked[it.key] = true;
          else if (it.correct && !p) missing = true;
          else if (!it.correct && p) wrongPicked.push(it.key);
        });
        if (!wrongPicked.length && !missing) { data.done = true; render(); return { ok: true, praise: q.praise }; }
        data.wrongCount++;
        const hint = wrongPicked.length
          ? q.hints[Math.min(data.wrongCount - 1, q.hints.length - 1)]
          : 'Çok yaklaştık! Plana eklenecek doğru adım(lar) hâlâ var.';
        wrongPicked.forEach(k => { const el = root.querySelector(`[data-remote="${k}"]`); if (el) el.classList.add('is-wrong'); });
        onReady(false);
        setTimeout(() => { wrongPicked.forEach(k => { data.picked[k] = false; }); render(); }, 460);
        return { ok: false, hint };
      }

      if (q.type === 'fen-rocket-tf') {
        const wrong = [];
        q.items.forEach(it => {
          if (data.locked[it.key]) return;
          if (data.placements[it.key] === it.answer) data.locked[it.key] = true;
          else wrong.push(it.key);
        });
        if (!wrong.length) {
          data.done = true; ui.selectedChip = null; render();
          return { ok: true, praise: q.praise };
        }
        data.wrongCount++;
        const hint = q.hints[Math.min(data.wrongCount - 1, q.hints.length - 1)];
        wrong.forEach(k => { const el = root.querySelector(`[data-tf-row="${k}"]`); if (el) el.classList.add('is-wrong'); });
        onReady(false);
        setTimeout(() => { wrong.forEach(k => delete data.placements[k]); ui.selectedChip = null; render(); }, 460);
        return { ok: false, hint };
      }

      // fen-kids, fen-puzzle, fen-efe
      const wrong = [];
      q.items.forEach(it => {
        if (data.locked[it.key]) return;
        if (data.placements[it.key] === it.answer) data.locked[it.key] = true;
        else wrong.push(it.key);
      });
      if (!wrong.length) {
        data.done = true; ui.selectedChip = null; ui.selectedSlot = null; render();
        return { ok: true, praise: q.praise };
      }
      data.wrongCount++;
      const hint = q.hints[Math.min(data.wrongCount - 1, q.hints.length - 1)];
      wrong.forEach(k => { const el = root.querySelector(`[data-slot="${k}"]`); if (el) el.classList.add('is-wrong'); });
      onReady(false);
      setTimeout(() => { wrong.forEach(k => delete data.placements[k]); ui.selectedChip = null; ui.selectedSlot = null; render(); }, 460);
      return { ok: false, hint };
    }

    render();
    return { check, isReady };
  }

  return { isFenType, mount };
})();
