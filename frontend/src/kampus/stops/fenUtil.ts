/* eslint-disable @typescript-eslint/no-explicit-any */
// Fen durak ekranlarının ortak yardımcıları (prototipte stops.js): uzay arka planı (spaceSky), 1920×1080 sahne
// ölçeği ve adım ilerlemesinin tarayıcıda tutulması (prototipte Store.lessonState / exerciseState).
import { useEffect, type RefObject } from 'react';

// ---------- Uzay arka planı: düz #3d426b zemine Flow'da çizilen şeffaf yıldızlar serpiştirilir ----------
// Ekran ne boyutta olursa olsun her yeri doldurur; küçük ve soluk tutulur (çocuğun gözü takılmasın).
// Yerleşim: titreşimli ızgara (eşit dağılım) + sabit tohum (her açılışta aynı görünüm).
const SKY = [
    { set: 'parilti', n: 6, cell: 150, min: 9, max: 16, op: [0.45, 0.8] },
    { set: 'yildiz', n: 2, cell: 260, min: 9, max: 13, op: [0.4, 0.65] },
    { set: 'nokta', n: 4, cell: 85, min: 3, max: 5, op: [0.35, 0.7] },
];
export function useSpaceSky(frameRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;
        const sky = document.createElement('div');
        sky.className = 'sp-sky'; sky.setAttribute('aria-hidden', 'true');
        frame.prepend(sky);
        let lastW = 0, lastH = 0;
        const draw = () => {
            const W = frame.clientWidth, H = frame.clientHeight;
            if (!W || !H || (Math.abs(W - lastW) < 40 && Math.abs(H - lastH) < 40)) return;
            lastW = W; lastH = H;
            let seed = 20261127;
            const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
            const used: { x: number; y: number; r: number }[] = [];   // öğeler üst üste binmesin
            let html = '';
            SKY.forEach((L) => {
                const cols = Math.max(1, Math.round(W / L.cell)), rows = Math.max(1, Math.round(H / L.cell));
                const cw = W / cols, ch = H / rows;
                let k = Math.floor(rnd() * L.n);
                for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                    const sz = L.min + rnd() * (L.max - L.min);
                    const x = c * cw + cw * (0.15 + rnd() * 0.7) - sz / 2;
                    const y = r * ch + ch * (0.15 + rnd() * 0.7) - sz / 2;
                    const rad = sz / 2 + 6;
                    if (used.some((u) => Math.hypot(u.x - x, u.y - y) < u.r + rad)) continue;
                    used.push({ x, y, r: rad });
                    const op = L.op[0] + rnd() * (L.op[1] - L.op[0]);
                    k = (k + 1 + Math.floor(rnd() * 2)) % L.n;
                    html += `<img src="/kampus/assets/arkaplan/uzay/${L.set}-${k + 1}.png" alt="" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${sz.toFixed(0)}px;opacity:${op.toFixed(2)}">`;
                }
            });
            sky.innerHTML = html;
        };
        draw();
        const ro = new ResizeObserver(draw);
        ro.observe(frame);
        return () => { ro.disconnect(); sky.remove(); };
    }, [frameRef]);
}

/** 1920×1080 iç çalışma alanını sahne genişliğine göre birebir oranla ölçekler (--mv-scale). */
export function useStageScale(stageRef: RefObject<HTMLElement | null>, frameRef?: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const sync = () => {
            const s = ((stage.clientWidth || 960) / 1920).toFixed(5);
            stage.style.setProperty('--mv-scale', s);
            frameRef?.current?.style.setProperty('--mv-scale', s);
        };
        sync();
        const ro = new ResizeObserver(sync);
        ro.observe(stage);
        return () => ro.disconnect();
    }, [stageRef, frameRef]);
}

// ---------- Adım ilerlemesi (tarayıcıda) ----------
// Sunucu yalnızca durağın bitişini ve cevapları tutar; hangi aşamanın/alıştırmanın bittiği (kaldığı yerden devam,
// "Tekrar oyna") prototipteki gibi tarayıcıda, öğrenci + konu başına saklanır.
export type StepProgress = { doneSteps: number[]; answers: Record<string, any>; tries: Record<string, any> };
const stepKey = (kind: 'anlatim' | 'alistirma', sid: string, topicId: string) => `yz-kampus:${kind}:${sid}:${topicId}`;
export function loadSteps(kind: 'anlatim' | 'alistirma', sid: string, topicId: string): StepProgress {
    try {
        const v = JSON.parse(localStorage.getItem(stepKey(kind, sid, topicId)) || 'null');
        if (v && Array.isArray(v.doneSteps)) return { doneSteps: v.doneSteps, answers: v.answers || {}, tries: v.tries || {} };
    } catch { /* bozuk kayıt: baştan */ }
    return { doneSteps: [], answers: {}, tries: {} };
}
export function saveSteps(kind: 'anlatim' | 'alistirma', sid: string, topicId: string, p: StepProgress) {
    try { localStorage.setItem(stepKey(kind, sid, topicId), JSON.stringify(p)); } catch { /* depolama dolu/kapalı */ }
}
