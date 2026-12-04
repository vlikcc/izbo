/* eslint-disable @typescript-eslint/no-explicit-any */
// 📖 Konu Özeti · defter görünümü (prototipte stops.js runSummary): çerçevesiz tam ekran mavi zemin, defter sayfaları
// alt alta kaydırılır; üstte Yazdır / PDF ve Okudum. Sayfaları defter.ts çizer (Defter.mount), yazdırma A4'tür.
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { toast } from '../core';
import { Defter, ensureDefterCss } from './defter';
import './fen.css';

export function DefterSummary({ topic, summary, exitHref, onFinish }: { topic: any; summary: any; exitHref: string; onFinish: () => void }) {
    const pagesRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ensureDefterCss();
        const host = pagesRef.current;
        if (!host) return;
        const cleanup = Defter.mount(host, topic, summary);
        return () => { cleanup(); host.innerHTML = ''; };
    }, [topic, summary]);

    return (
        <div className="mv-frame mv-defter-frame" aria-label={`Konu Özeti · ${topic.title}`}>
            <Link className="mv-close defter-close" to={exitHref} aria-label="Patikaya dön" title="Kapat">✕</Link>
            <div className="defter-stage">
                <div className="defter-top-bar">
                    <button type="button" className="defter-print-btn" id="print" onClick={() => Defter.print(topic, summary, () => toast('Yazdırma açılamadı.'))}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <polyline points="6 9 6 2 18 2 18 9" />
                            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <rect x="6" y="14" width="12" height="8" />
                        </svg>
                        <span>Yazdır / PDF</span>
                    </button>
                    <button type="button" className="defter-done-btn" id="fwd" onClick={onFinish}>Okudum <span aria-hidden="true">✓</span></button>
                </div>
                {/* İçini defter.ts çizer; React bu kutunun içine dokunmaz */}
                <div ref={pagesRef} className="defter-pages" />
            </div>
        </div>
    );
}
