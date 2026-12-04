/* eslint-disable @typescript-eslint/no-explicit-any */
// 🎧 Sayfa anlatımı (prototipte stops.js runLesson, pageLesson düzeni): her adım kendi video oynatıcısı ve soruları
// olan etkileşimli bir HTML sayfasıdır (public/kampus/anlatim/<konu>/asama-N/index.html), ekranın tamamında iframe'de açılır.
// Platform çubukları gizlidir; ← n/N →, Sorun Bildir ve çıkış (logo) aşama sayfasının üst satırındadır.
//
// Mesajlar (yalnız o an açık olan aşamanın iframe'inden kabul edilir):
//   sayfa → platform: "yz-asama-bitti" aşama tamamlandı · "yz-cikis" logoya basıldı, konu sayfasına dön ·
//                     "yz-hazir" sayfa açıldı, gezinme durumunu ister · "yz-onceki" / "yz-sonraki" / "yz-sorun"
//   platform → sayfa: "yz-durum" { adim, toplam, onceki, sonraki, kilit, bitir }
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { stopSpeak, toast } from '../core';
import { ReportDialog } from './fenShared';
import { loadSteps, saveSteps } from './fenUtil';

type Props = {
    topic: any;
    topicId: string;
    sid: string;
    slides: { text?: string; page: string }[];
    exitHref: string;
    /** Bütün aşamalar ilk kez bittiğinde (öğrenci Bitir'e basmadan çıksa da uydu renklensin diye durak hemen kaydedilir). */
    onComplete: () => void;
    /** Son aşamada Bitir. */
    onFinish: () => void;
};

export function PageLesson({ topic, topicId, sid, slides, exitHref, onComplete, onFinish }: Props) {
    const navigate = useNavigate();
    const n = slides.length;
    const [done, setDone] = useState<number[]>(() => {
        const p = loadSteps('anlatim', sid, topicId);
        // Bitmiş anlatım yeniden açılınca baştan izlenir (prototipte resetLessonProg)
        if (p.doneSteps.length >= n) { saveSteps('anlatim', sid, topicId, { ...p, doneSteps: [] }); return []; }
        return p.doneSteps;
    });
    const [idx, setIdx] = useState(() => {
        const first = Array.from({ length: n }, (_, i) => i).find((i) => !done.includes(i));
        return done.length > 0 && first !== undefined ? first : 0;
    });
    const [report, setReport] = useState(false);
    const frameRef = useRef<HTMLIFrameElement>(null);
    const completed = useRef(false);

    // ---- Gezinme durumu ----
    const allWatched = done.length >= n;
    const isLast = idx === n - 1;
    const curDone = done.includes(idx);
    const finish = allWatched && isLast;
    const prevDisabled = idx === 0;
    const nextDisabled = finish ? false : isLast && !curDone;

    const sendNav = useCallback(() => {
        const w = frameRef.current?.contentWindow;
        if (!w) return;
        w.postMessage({ tip: 'yz-durum', adim: idx + 1, toplam: n, onceki: !prevDisabled, sonraki: !nextDisabled, kilit: !curDone, bitir: finish }, location.origin);
    }, [idx, n, prevDisabled, nextDisabled, curDone, finish]);
    useEffect(() => { sendNav(); }, [sendNav]);

    const markDone = useCallback((i: number) => {
        if (done.includes(i)) return;
        const next = [...done, i].sort((a, b) => a - b);
        setDone(next);
        saveSteps('anlatim', sid, topicId, { ...loadSteps('anlatim', sid, topicId), doneSteps: next });
        if (next.length >= n && !completed.current) { completed.current = true; onComplete(); }
    }, [done, sid, topicId, n, onComplete]);

    const goPrev = useCallback(() => { if (idx > 0) setIdx(idx - 1); }, [idx]);
    const goNext = useCallback(() => {
        if (!done.includes(idx)) { toast('Sonraki aşamaya geçmek için önce bu aşamanın videosunu ve sorularını bitirmelisin.'); return; }
        if (idx < n - 1) { setIdx(idx + 1); return; }
        if (done.length < n) {
            const first = Array.from({ length: n }, (_, i) => i).find((i) => !done.includes(i)) ?? 0;
            toast(`Önce izlemediğin ${first + 1}. bölümü tamamlamalısın.`);
            setIdx(first);
            return;
        }
        onFinish();
    }, [idx, n, done, onFinish]);

    // ---- Aşama sayfasından gelen mesajlar ----
    const handlers = useRef({ markDone, goPrev, goNext, sendNav, idx });
    useEffect(() => { handlers.current = { markDone, goPrev, goNext, sendNav, idx }; });
    useEffect(() => {
        const onMsg = (e: MessageEvent) => {
            const w = frameRef.current?.contentWindow;
            if (!w || e.source !== w || !e.data) return;
            const h = handlers.current;
            const tip = e.data.tip;
            if (tip === 'yz-asama-bitti') h.markDone(h.idx);
            else if (tip === 'yz-cikis') navigate(exitHref);
            else if (tip === 'yz-hazir') h.sendNav();
            else if (tip === 'yz-onceki') h.goPrev();
            else if (tip === 'yz-sonraki') h.goNext();
            else if (tip === 'yz-sorun') setReport(true);
        };
        window.addEventListener('message', onMsg);
        return () => { window.removeEventListener('message', onMsg); stopSpeak(); };
    }, [navigate, exitHref]);

    const sc = slides[idx];
    return (
        <div className="mv-frame is-space is-space-lesson is-page-lesson" aria-label={`Konu Anlatımı · ${topic.title}`}>
            <div className="sp-win">
                <div className="sp-body">
                    <div className="sp-video">
                        <div className="sp-screen">
                            <div className="mv-stage">
                                {/* "Bitir" ve aşamalar arası geçiş platformda; iframe her aşamada yeniden kurulur */}
                                <iframe
                                    key={idx} ref={frameRef} className="mv-page" src={sc.page}
                                    title={`${idx + 1}. aşama: ${sc.text || ''}`}
                                    allow="autoplay; fullscreen" allowFullScreen
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {report ? (
                <ReportDialog
                    subtitle={`${topic.title} · ${idx + 1}. adım`}
                    reasons={['Ses gelmiyor', 'Görüntü veya animasyon açılmıyor', 'Anlatımda hata var', 'Diğer']}
                    onClose={() => setReport(false)}
                />
            ) : null}
        </div>
    );
}
