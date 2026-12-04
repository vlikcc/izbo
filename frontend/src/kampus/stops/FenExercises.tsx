/* eslint-disable @typescript-eslint/no-explicit-any */
// ✏️ Fen alıştırmaları (prototipte stops.js runExercises, Fen "uzay" düzeni): yıldızlı tam ekran zemin, ortada pencere —
// üstte konu adı · YZ KAMPÜS · ✕, içte 1920×1080 alıştırma alanı (16:9), altta Sorun Bildir · ← n/N → · Tekrar oyna · Kontrol et.
// Zengin Fen etkinliklerini fenEx.ts çizer (FenEx.mount); bu bileşen akışı yönetir:
//   Kontrol et → doğruysa övgü, adım tamamlanır (İleri / Bitir) · yanlışsa ipucu alt şeritte, yanlış sayısı artar.
// Çözmeden ileri geçilebilir (sayılmaz); bütün adımlar bitmeden Bitir çıkmaz. İlk denemedeki yanlış sayısı durak
// cevabına yazılır (sunucu "ilk denemede doğru" yıldızlarını buna göre verir); "Tekrar oyna" bu kaydı değiştirmez.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PRAISE, STOP_TYPES, pick, sfx, speak, stopSpeak, toast } from '../core';
import { FenEx } from './fenEx';
import { ICO_REPORT, ReportDialog } from './fenShared';
import { loadSteps, saveSteps, useSpaceSky, useStageScale, type StepProgress } from './fenUtil';
import { withQ } from './util';

type Props = {
    topic: any;
    topicId: string;
    sid: string;
    exercises: any[];
    exitHref: string;
    /** Bütün alıştırmalar ilk kez bittiğinde (Bitir'e basmadan ✕ ile çıkılsa da uydu renklensin). */
    onComplete: (answers: Record<string, any>) => void;
    /** Son alıştırmada Bitir. */
    onFinish: (answers: Record<string, any>) => void;
    /** Bitmiş alıştırmalar yeniden açılınca gösterilen ekrandaki "Sıradaki durak". */
    nextStop?: string;
};

type Fb = { cls: string; body: ReactNode };

export function FenExercises(props: Props) {
    const { sid, topicId, exercises } = props;
    const [prog, setProg] = useState<StepProgress>(() => loadSteps('alistirma', sid, topicId));
    const allDone = prog.doneSteps.length >= exercises.length;
    // Bitmiş alıştırma yeniden açılınca sorular yerine bitiş ekranı gelir; "Bir daha çöz" ile baştan çözülür.
    // İlk denemedeki cevaplar silinmez: başarı puanı ve yıldızlar korunur.
    // Karar yalnız açılışta verilir: son alıştırma çözülünce öğrenci geri bildirimi görüp "Bitir"e kendisi basar.
    const [running, setRunning] = useState(() => !allDone);
    if (!running) {
        const firstOk = Object.values(prog.answers).filter((a: any) => a && a.wrong === 0).length;
        const st = STOP_TYPES.alistirma;
        const ns = props.nextStop ? STOP_TYPES[props.nextStop] : null;
        return (
            <div className="done">
                <div className="done-badge">{st.icon}</div>
                <h2>{st.label} tamamlandı!</h2>
                {Object.keys(prog.answers).length ? <p>{firstOk}/{exercises.length} ilk denemede doğru</p> : null}
                <div className="done-actions">
                    {ns ? <Link className="btn btn-primary btn-lg" to={ns.sheet ? withQ(props.exitHref, 'kagit=1') : `/ogrenci/konu/${topicId}?durak=${props.nextStop}`}>Sıradaki: {ns.icon} {ns.label}</Link> : null}
                    <button type="button" className={`btn ${ns ? 'btn-ghost' : 'btn-primary btn-lg'}`} onClick={() => {
                        const p = { ...prog, doneSteps: [], tries: {} };
                        saveSteps('alistirma', sid, topicId, p); setProg(p); setRunning(true);
                    }}>🔁 Bir daha çöz</button>
                    <Link className="btn btn-ghost" to={props.exitHref}>Patikaya dön</Link>
                </div>
            </div>
        );
    }
    return <FenExerciseRunner {...props} prog={prog} setProg={setProg} />;
}

function FenExerciseRunner({ topic, topicId, sid, exercises: list, exitHref, onComplete, onFinish, prog, setProg }: Props & { prog: StepProgress; setProg: (p: StepProgress) => void }) {
    const frameRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const qboxRef = useRef<HTMLDivElement>(null);
    const spkRef = useRef<HTMLButtonElement>(null);
    const nextRef = useRef<HTMLButtonElement>(null);
    useSpaceSky(frameRef);
    useStageScale(stageRef, frameRef);

    const n = list.length;
    const [i, setI] = useState(() => {
        const open = list.findIndex((_, k) => !prog.doneSteps.includes(k));
        return prog.doneSteps.length > 0 && open >= 0 ? open : 0;
    });
    const [nonce, setNonce] = useState(0);              // "Tekrar oyna": aynı etkinliği boş hâliyle yeniden kur
    const [phase, setPhase] = useState<'answer' | 'next'>('answer');
    const [chkDisabled, setChkDisabled] = useState(true);
    const [replayHidden, setReplayHidden] = useState(true);
    const [fb, setFb] = useState<Fb>({ cls: '', body: null });
    const [speaking, setSpeaking] = useState(false);
    const [report, setReport] = useState(false);
    const ctl = useRef<{ check: () => any; isReady: () => boolean } | null>(null);
    const cur = useRef({ wrong: 0, hints: 0, picks: [] as string[], finished: false });
    const progRef = useRef(prog);
    progRef.current = prog;
    const completed = useRef(false);

    const q = list[i];
    const alreadyDone = prog.doneSteps.includes(i);
    // Üst panelde yalnız etkinliğin sabit ana sorusu (q.question) durur; adım yönlendirmeleri alt mesaj alanındadır
    const curPrompt: string = q.question || q.yonerge || q.prompt;

    // ---- Etkinliği kur (soru değişince ya da "Tekrar oyna"da) ----
    useEffect(() => {
        const box = qboxRef.current;
        if (!box) return;
        const p = progRef.current;
        const done = p.doneSteps.includes(i) && nonce === 0;
        // Yarım bırakılan sorunun yanlış sayısı kayıtlıdır: geri-ileri ya da sayfayı yenilemek yanlışı silmez
        const prevTry = !done ? p.tries[q.id] : null;
        cur.current = { wrong: prevTry ? prevTry.wrong : 0, hints: prevTry ? prevTry.hints : 0, picks: prevTry ? [...prevTry.picks] : [], finished: false };
        let answering = !done;
        setPhase(done ? 'next' : 'answer');
        setChkDisabled(true);
        setReplayHidden(!done);
        setFb(done && q.praise ? { cls: 'is-ok', body: <b>{q.praise}</b> } : { cls: '', body: null });
        ctl.current = FenEx.mount(box, q, {
            alreadyDone: done,
            onReady: (ready: boolean) => { if (answering) setChkDisabled(!ready); },
            onToast: (t: string) => toast(t),
            onInfo: (text: string) => setFb({ cls: 'is-ok', body: <b>{text}</b> }),
            onStep: (text: string) => setFb({ cls: 'is-step', body: text }),
            onAutoDone: (res: any) => {
                if (!answering) return;
                answering = false;
                sfx.correct();
                setFb({ cls: 'is-ok', body: <b>{(res && res.praise) || q.praise || pick(PRAISE)}</b> });
                stepDone();
            },
        });
        // Soru her zaman seslendirilir: açılışta kendiliğinden, hoparlöre dokununca yeniden
        const t = setTimeout(() => { if (spkRef.current) sayPrompt(); }, 350);
        return () => { clearTimeout(t); stopSpeak(); box.innerHTML = ''; answering = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [i, nonce]);

    const spkTimer = useRef(0);
    function sayPrompt() {
        setSpeaking(true);
        clearTimeout(spkTimer.current);
        spkTimer.current = window.setTimeout(() => setSpeaking(false), 1500 + curPrompt.length * 85);  // ses yoksa da halkalar dursun
        speak(curPrompt);
    }
    useEffect(() => () => clearTimeout(spkTimer.current), []);

    const keepTry = () => {
        const p = progRef.current;
        const next = { ...p, tries: { ...p.tries, [q.id]: { wrong: cur.current.wrong, hints: cur.current.hints, picks: [...cur.current.picks] } } };
        saveSteps('alistirma', sid, topicId, next); setProg(next);
    };

    // Adım tamamlandı: cevap kaydı (ilk tamamlamadaki yanlış sayısıyla) ve ilerleme
    function stepDone() {
        const p = progRef.current;
        const answers = { ...p.answers };
        if (!answers[q.id]) answers[q.id] = { step: 'practice', wrong: cur.current.wrong, hints: cur.current.hints, picks: cur.current.picks };
        const doneSteps = p.doneSteps.includes(i) ? p.doneSteps : [...p.doneSteps, i].sort((a, b) => a - b);
        const next = { ...p, answers, doneSteps };
        saveSteps('alistirma', sid, topicId, next); setProg(next);
        progRef.current = next;
        // Tüm alıştırmalar tamamlandığı anda durağı kaydet (Bitir'e basmadan ✕ ile çıkılsa bile uydu renklensin)
        if (doneSteps.length >= n && !completed.current) { completed.current = true; onComplete(answers); }
        cur.current.finished = true;
        setPhase('next');
        setChkDisabled(true);
        setReplayHidden(false);
        setTimeout(() => nextRef.current?.focus({ preventScroll: true }), 0);
    }

    function onCheck() {
        if (phase === 'next' || !ctl.current) return;
        const res = ctl.current.check();
        if (res.noop) return;
        if (res.ok) {
            sfx.correct();
            setFb({ cls: 'is-ok', body: <b>{res.praise || pick(PRAISE)}</b> });
            stepDone();
            return;
        }
        cur.current.wrong++; cur.current.picks.push('deneme'); keepTry();
        sfx.wrong();
        // Cevap gösterilmez; her yanlışta bir sonraki (daha açık) ipucu alt şeritte
        setFb({ cls: 'is-hint', body: <><b>💡 İpucu:</b> {res.hint || 'Bir daha kontrol edelim!'}</> });
    }

    function onReplay() {
        setNonce((x) => x + 1);
    }

    // ---- Gezinme ----
    const stepFinished = phase === 'next' || alreadyDone;
    const canFinishNow = prog.doneSteps.length >= n && i === n - 1 && stepFinished;
    const goTo = (k: number) => { stopSpeak(); setNonce(0); setI(k); };
    function advance() {
        const p = progRef.current;
        if (i < n - 1) return goTo(i + 1);
        if (p.doneSteps.length < n) {
            const k = list.findIndex((_, x) => !p.doneSteps.includes(x));
            toast(`Önce tamamlamadığın ${k + 1}. alıştırmayı çözmelisin.`);
            return goTo(k);
        }
        stopSpeak();
        onFinish(p.answers);
    }
    function onNext() {
        if (stepFinished) return advance();
        // Çözmeden geçmek serbest; bu soru tamamlanmış sayılmaz
        if (i < n - 1) return goTo(i + 1);
        const p = progRef.current;
        const firstOpen = list.findIndex((_, k) => !p.doneSteps.includes(k));
        if (firstOpen >= 0) {
            toast(`Bitirmek için çözmediğin ${n - p.doneSteps.length} alıştırma var. ${firstOpen + 1}. alıştırmaya dönüyoruz.`);
            return goTo(firstOpen);
        }
        advance();
    }

    const checked = phase === 'next';
    return (
        <div ref={frameRef} className="mv-frame mv-ex-frame is-space" aria-label={`Alıştırmalar · ${topic.title}`}>
            <div className="sp-win">
                <div className="sp-head">
                    <span className="sp-title">{topic.title}</span>
                    <span className="sp-brand">YZ KAMPÜS</span>
                    <Link className="mv-close sp-btn sp-close" to={exitHref} aria-label="Patikaya dön" title="Kapat"><span aria-hidden="true">✕</span></Link>
                </div>
                <div className="sp-body">
                    <div ref={stageRef} className="mv-stage mv-ex-stage">
                        <div className="mv-canvas" key={`${i}:${nonce}`}>
                            <div className={`mv-scene mv-ex-scene is-fex is-${q.type}`}>
                                <div className="mv-ex-board is-fex">
                                    <div className="sp-q">
                                        <button ref={spkRef} className={`sp-spk${speaking ? ' is-speaking' : ''}`} type="button" aria-label="Soruyu dinle" title="Soruyu dinle" onClick={sayPrompt}>
                                            <span className="sp-ring" /><span className="sp-ring" />
                                            <span className="sp-spk-ico">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9.5h3l4.5-4v13L8 14.5H5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>
                                            </span>
                                        </button>
                                        <div className="sp-q-txt"><p className="sp-yonerge">{curPrompt}</p></div>
                                    </div>
                                    {/* İçini fenEx.ts çizer; React bu kutunun içine dokunmaz */}
                                    <div ref={qboxRef} id="qbox" className="mv-ex-qbox is-fex" />
                                    <div className={`mv-ex-foot${fb.cls ? ' ' + fb.cls : ''}`} id="pfb">
                                        <div className="fb-msg" id="fbmsg" aria-live="polite">{fb.body}</div>
                                        <div className="mv-ex-btns" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="sp-foot">
                    <div className="sp-left">
                        <button type="button" className="mv-tool-btn mv-report-btn sp-btn" title="Sorun bildir" onClick={() => { stopSpeak(); setReport(true); }}>{ICO_REPORT}<span>Sorun Bildir</span></button>
                    </div>
                    <div className="sp-pager" role="group" aria-label="Bölüm geçişi">
                        <button type="button" className="mv-nav-btn is-prev sp-btn sp-prev" aria-label="Geri" disabled={i === 0} onClick={() => { if (i > 0) goTo(i - 1); }}><span aria-hidden="true">←</span></button>
                        <span className="mv-step sp-step" aria-live="polite">{i + 1} / {n}</span>
                        <button ref={nextRef} type="button" className={`mv-nav-btn is-next sp-btn sp-next${canFinishNow ? ' is-finish' : ''}`} aria-label={canFinishNow ? 'Bitir' : 'İleri'} onClick={onNext}>
                            {canFinishNow ? <>Bitir <span aria-hidden="true">✓</span></> : <span aria-hidden="true">→</span>}
                        </button>
                    </div>
                    <div className="sp-right">
                        <span className="sp-chk-slot">
                            {/* "Tekrar oyna": yalnız soru bir kez bitirilince görünür; ilk denemedeki cevabı ve puanı değiştirmez */}
                            <button type="button" className="sp-btn sp-chk sp-replay" hidden={replayHidden} onClick={onReplay}><span className="sp-ico" aria-hidden="true">↻</span> Tekrar oyna</button>
                            <button type="button" id="chk" className={`sp-btn sp-chk${checked ? ' is-checked' : ''}`} disabled={checked || chkDisabled} onClick={onCheck}><span className="sp-ico" aria-hidden="true">✓</span> Kontrol et</button>
                        </span>
                    </div>
                </div>
            </div>
            {report ? (
                <ReportDialog subtitle={`${topic.title} · Alıştırma ${i + 1}`} reasons={['Soruda hata var', 'Seçenekler veya yazma alanı çalışmıyor', 'Diğer']} onClose={() => setReport(false)} />
            ) : null}
        </div>
    );
}
