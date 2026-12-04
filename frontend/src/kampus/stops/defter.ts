/* eslint-disable */
// @ts-nocheck — ilkokul-platformu prototipinden (js/defter.js) olduğu gibi taşındı.
// Konu Özeti'ni A4 çizgili defter sayfası (ya da çok sayfalı resimli defter notu) olarak gösterir ve yazdırır.
// Değişenler: UI.esc yerine kampüs çekirdeğinin esc'i; görünüm public/kampus/css/defter.css'te (aynı dosya
// hem ekranda hem yazdırma çerçevesinde kullanılır; sunucu CSP'si satır içi <style>'a izin vermez).
import { esc } from '../core';

const UI = { esc };
export const DEFTER_CSS = '/kampus/css/defter.css?v=1';

// Ekranda defter stilleri bir kez <link> ile eklenir (sınıf adları defter- önekli, kampüs dışına taşmaz).
export function ensureDefterCss() {
  if (document.querySelector('link[data-kampus-defter]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = DEFTER_CSS; l.dataset.kampusDefter = '1';
  document.head.appendChild(l);
}

export const Defter = (() => {
  const SHY = '­';
  const RULE_GAP_EM = 0.739;
  const ROWS = 60;   // sayfaya sığandan fazla; taşan çizgiler gizlenir

  // ---- Türkçe heceleme (Chrome'da Türkçe heceleme sözlüğü yok) ----
  // Hece sınırı, ünlüden önceki son ünsüzün önüne düşer (a-ta, ar-ka, Türk-çe);
  // yan yana iki ünlü arasından bölünür (sa-at). Satır başında/sonunda tek harf kalmaz.
  const TR_VOWELS = new Set('aeıioöuüâîûAEIİOÖUÜÂÎÛ');
  const TR_WORD = /[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]+/g;
  function hyphenateWord(word) {
    const v = [];
    for (let i = 0; i < word.length; i++) if (TR_VOWELS.has(word[i])) v.push(i);
    let out = '', last = 0;
    for (let n = 1; n < v.length; n++) {
      const at = v[n] - v[n - 1] - 1 === 0 ? v[n] : v[n] - 1;
      if (at >= 2 && word.length - at >= 2) { out += word.slice(last, at) + SHY; last = at; }
    }
    return out + word.slice(last);
  }
  const hyphenate = text => text.replace(TR_WORD, hyphenateWord);

  // ---- İçerik: yalnız yazı, satır sonu ve kırmızı parçalar ----
  // Defter uygulamasının çıktısındaki html bu kurala göre temizlenip kurulur.
  function htmlToNodes(html) {
    const tpl = document.createElement('template');   // etkisiz: hiçbir şey çalışmaz/yüklenmez
    tpl.innerHTML = html;
    const out = document.createDocumentFragment();
    (function walk(src, dst, red) {
      for (const n of src.childNodes) {
        if (n.nodeType === Node.TEXT_NODE) dst.appendChild(document.createTextNode(n.data));
        else if (n.nodeType !== Node.ELEMENT_NODE) continue;
        else if (n.tagName === 'BR') dst.appendChild(document.createTextNode('\n'));
        else if (n.tagName === 'DIV' || n.tagName === 'P') {
          if (dst.lastChild || dst !== out) dst.appendChild(document.createTextNode('\n'));
          walk(n, dst, red);
        } else if (!red && n.classList.contains('ink-red')) {
          const span = document.createElement('span');
          span.className = 'defter-red';
          walk(n, span, true);
          dst.appendChild(span);
        } else walk(n, dst, red);
      }
    })(tpl.content, out, false);
    return out;
  }

  // Eski biçimdeki özet (ana fikir, maddeler, örnek) defter satırlarına dönüşür.
  function summaryNodes(S) {
    const frag = document.createDocumentFragment();
    const text = t => frag.appendChild(document.createTextNode(t));
    const red = t => { const s = document.createElement('span'); s.className = 'defter-red'; s.textContent = t; frag.appendChild(s); };
    if (S.idea) { red('Ana fikir: '); text(S.idea + '\n'); }
    (S.points || []).forEach(p => text('\n• ' + p));
    if (S.points && S.points.length) text('\n');
    if (S.example) {
      text('\n'); red('Örnek: ' + S.example.title);
      (S.example.lines || []).forEach(l => text('\n' + l));
    }
    return frag;
  }

  function hyphenateIn(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      if (t.parentElement && t.parentElement.closest('.defter-way-art, .defter-footer')) continue;
      t.data = hyphenate(t.data);
    }
  }

  // Satır 0 boş kenar (çizgi yok); her satırda üst (büyük harf) ve alt (taban) çizgisi.
  function rulesHtml(count = ROWS) {
    let h = '';
    for (let r = 1; r <= count; r++) {
      h += `<div class="defter-rule" style="top:calc(var(--row) * ${r} + var(--cap-line) - 0.5px)"></div>`;
      h += `<div class="defter-rule" style="top:calc(var(--row) * ${r} + var(--base-line) - 0.5px)"></div>`;
    }
    return h;
  }

  // Çok sayfalı resimli defter notu (S.notebook.pages)
  function isRich(S) {
    return !!(S && S.notebook && Array.isArray(S.notebook.pages) && S.notebook.pages.length);
  }

  function buildRichPages(topic, S) {
    const stack = document.createElement('div');
    stack.className = 'defter-stack';
    const pages = S.notebook.pages;
    pages.forEach((p, idx) => {
      if (p.type === 'cutout') {
        const el = document.createElement('section');
        el.className = 'defter-cutout-page';
        el.lang = 'tr';
        el.setAttribute('aria-label', p.label || 'Öğretmen kes-yapıştır görsel sayfası');
        const rowsCount = p.rows || 8;
        const items = p.items || [];
        let rowsHtml = '';
        for (let r = 0; r < rowsCount; r++) {
          rowsHtml += `<div class="defter-cut-strip">${items.map(it =>
            `<div class="defter-cut-cell"><span class="defter-cut-num">${UI.esc(it.n)}</span><img src="${UI.esc(it.src)}" alt="${UI.esc(it.alt || '')}"></div>`
          ).join('')}</div>`;
        }
        el.innerHTML = `<div class="defter-cutout-inner">
          <header class="defter-cutout-head">
            <h2 class="defter-cutout-title">${UI.esc(p.title || '✂ Öğretmen İçin Kes-Yapıştır Defter Görselleri')}</h2>
            <span class="defter-cutout-note">${UI.esc(p.note || '')}</span>
          </header>
          <div class="defter-cut-wrap">
            ${p.subtitle ? `<p class="defter-cutout-sub">${UI.esc(p.subtitle)}</p>` : ''}
            <div class="defter-cut-strips">${rowsHtml}</div>
          </div>
        </div>`;
        stack.appendChild(el);
        return;
      }

      const page = document.createElement('section');
      page.className = 'defter-page is-rich';
      page.lang = 'tr';
      page.setAttribute('aria-label', `Defter sayfası ${idx + 1}`);
      const hasTitle = !!p.title;
      const footerHtml = (p.footerLeft || p.footerRight)
        ? `<footer class="defter-footer" aria-hidden="true"><span>${UI.esc(p.footerLeft || '')}</span><span>${UI.esc(p.footerRight || '')}</span></footer>`
        : '';
      page.innerHTML = `<div class="defter-margin"></div>
        <div class="defter-rules" aria-hidden="true">${rulesHtml(p.rules || 27)}</div>
        ${hasTitle ? `<h2 class="defter-title defter-bold">${UI.esc(p.title)}</h2>` : ''}
        <div class="defter-text${hasTitle ? '' : ' no-title'}">${p.bodyHtml || ''}</div>
        ${footerHtml}`;
      hyphenateIn(page.querySelector('.defter-text'));
      stack.appendChild(page);
    });
    return stack;
  }

  // Sayfa öğesini kurar (ekranda ve yazdırmada aynı).
  function build(topic, S) {
    if (isRich(S)) return buildRichPages(topic, S);
    const nb = S.notebook;
    const page = document.createElement('div');
    page.className = 'defter-page';
    page.lang = 'tr';
    page.innerHTML = `<div class="defter-margin"></div><div class="defter-rules" aria-hidden="true">${rulesHtml()}</div>
      <h2 class="defter-title"></h2><div class="defter-text"></div>`;
    page.querySelector('.defter-title').textContent = ((nb && nb.title) || topic.title).toLocaleUpperCase('tr');
    const body = page.querySelector('.defter-text');
    body.appendChild(nb && nb.html ? htmlToNodes(nb.html) : summaryNodes(S));
    hyphenateIn(body);
    return page;
  }

  // Sığmazsa sayfa aşağı doğru uzar (çizgiler devam eder).
  function fitLength(page) {
    if (!page || page.classList.contains('is-rich')) return;
    const body = page.querySelector('.defter-text');
    page.classList.toggle('is-long', false);
    if (body.scrollHeight > body.clientHeight + 1) page.classList.add('is-long');
  }

  // Ekranda: çizgi aralığı tam cihaz pikseli olsun diye yazı boyutunu çok az ayarla;
  // bütün çizgiler aynı alt-piksel kaymasını paylaşır ve her aralık eşit görünür.
  function pixelSnap(page) {
    const probe = page.querySelector('.defter-rules');
    const snap = () => {
      page.style.removeProperty('--defter-fs');
      const fs = parseFloat(getComputedStyle(probe).fontSize);
      if (!fs) return;
      const dpr = window.devicePixelRatio || 1;
      const gap = Math.max(1, Math.round(fs * RULE_GAP_EM * dpr)) / dpr;
      page.style.setProperty('--defter-fs', `${gap / RULE_GAP_EM}px`);
      fitLength(page);
    };
    snap();
    const ro = new ResizeObserver(snap);
    ro.observe(page);
    return () => ro.disconnect();
  }

  // Konu Özeti ekranına sayfayı yerleştirir; ekrandan çıkınca gözlemciyi bırakmak için temizleyici döndürür.
  function mount(container, topic, S) {
    const root = build(topic, S);
    container.appendChild(root);
    const pages = root.classList.contains('defter-stack')
      ? [...root.querySelectorAll('.defter-page')]
      : [root];
    let stops = pages.map(pixelSnap);
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!root.isConnected) return;
        stops.forEach(fn => fn());
        stops = pages.map(pixelSnap);
      });
    }
    return () => stops.forEach(fn => fn());
  }

  // A4 yazdırma: gizli çerçevede yalnız sayfa(lar); tarayıcının yazdırma penceresinden PDF olarak da kaydedilir.
  function print(topic, S, onError) {
    const root = build(topic, S);
    const multi = isRich(S);
    const css = new URL(DEFTER_CSS, document.baseURI).href;
    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
      <base href="${UI.esc(document.baseURI)}">
      <title>${UI.esc(topic.title)} · Konu Özeti</title><link rel="stylesheet" href="${css}"></head>
      <body class="defter-print${multi ? ' is-multi' : ''}">${root.outerHTML}</body></html>`;
    const fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true');
    fr.style.cssText = 'position:fixed;width:210mm;height:297mm;border:0;left:-10000px;top:0';
    document.body.appendChild(fr);
    fr.onload = () => {
      const doc = fr.contentDocument;
      const imgs = [...doc.querySelectorAll('img')];
      const imgsReady = Promise.all(imgs.map(img => img.complete
        ? Promise.resolve()
        : new Promise(res => { img.onload = res; img.onerror = res; })));
      const go = () => {
        try {
          if (!multi) fitLength(doc.querySelector('.defter-page'));
          fr.contentWindow.focus();
          fr.contentWindow.print();
        } catch (e) { if (onError) onError(e); }
        setTimeout(() => fr.remove(), 60000);
      };
      Promise.all([doc.fonts ? doc.fonts.ready : Promise.resolve(), imgsReady]).then(go);
    };
    fr.srcdoc = html;
  }

  return { mount, print, build, hyphenate };
})();
