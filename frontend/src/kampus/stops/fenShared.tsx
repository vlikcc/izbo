// Fen durak ekranlarının ortak bileşenleri (prototipte stops.js): Sorun Bildir penceresi ve simgesi.
// Yardımcılar (uzay arka planı, sahne ölçeği, adım ilerlemesi) fenUtil.ts'te.
import { useState } from 'react';
import { sfx, toast } from '../core';
import { KampusModal } from '../components/Modal';
import './fen.css';

export const ICO_REPORT = (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

// ---------- ⚠️ Sorun Bildir (prototipte de yalnızca teşekkür eder; bildirim henüz bir yere gönderilmez) ----------
export function ReportDialog({ subtitle, reasons, onClose }: { subtitle: string; reasons: string[]; onClose: () => void }) {
    const [reason, setReason] = useState(reasons[0]);
    const [note, setNote] = useState('');
    return (
        <KampusModal title="⚠️ Sorun Bildir" onClose={onClose}>
            <p className="small muted">{subtitle}</p>
            <div className="mv-rp-opts" role="radiogroup" aria-label="Sorun türü">
                {reasons.map((r) => (
                    <label key={r} className="mv-rp-opt"><input type="radio" name="rpreason" value={r} checked={reason === r} onChange={() => setReason(r)} /><span>{r}</span></label>
                ))}
            </div>
            <textarea className="bq-text mv-rp-note" rows={3} maxLength={300} placeholder="İstersen kısaca açıklayabilirsin…" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="nick-actions">
                <button type="button" className="yz-btn yz-btn-outline" onClick={onClose}>Vazgeç</button>
                <button type="button" className="yz-btn yz-btn-primary" onClick={() => { onClose(); sfx.correct(); toast('Sorun bildirimin alındı, teşekkür ederiz! ✓', 'ok'); }}>Gönder</button>
            </div>
        </KampusModal>
    );
}
