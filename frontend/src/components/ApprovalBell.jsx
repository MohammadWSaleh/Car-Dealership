import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { usd2 } from '../utils.js';

const Bell = () => <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;

// Header bell for approvers: price exceptions and refunds waiting for a decision. Clicking an item opens the page where it is decided.
export default function ApprovalBell() {
  const { t } = useTranslation(); const { user } = useAuth(); const [open, setOpen] = useState(false); const box = useRef(null);
  const isApprover = user?.role === 'sales_manager';
  const q = useQuery({ queryKey: ['approvals'], queryFn: () => api.get('/approvals/pending'), enabled: isApprover, refetchInterval: 30000 });
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  if (!isApprover) return null;
  const data = q.data || { total: 0, exceptions: [], refunds: [] }; const n = data.total;
  const items = [
    ...data.exceptions.map((e) => ({ key: `e${e.id}`, to: '/staff/exceptions', kind: t('bell.exception'), title: `#${e.deal_id} ${e.contact_name}`, sub: `${e.description} · \u2066${usd2(e.price_usd)}\u2069`, who: e.requested_by_name })),
    ...data.refunds.map((r) => ({ key: `r${r.id}`, to: '/staff/payments?status=pending_approval', kind: t('bell.refund'), title: `#${r.deal_id} ${r.contact_name}`, sub: `\u2066${Number(r.amount).toLocaleString()} ${r.currency}\u2069${r.reason ? ` · ${r.reason}` : ''}`, who: r.requested_by_name })),
  ];
  return <div className="relative" ref={box}>
    <button type="button" className="bell-btn" aria-haspopup="true" aria-expanded={open} aria-label={n ? `${t('bell.aria')}: ${t('bell.count', { count: n })}` : t('bell.aria')} onClick={() => setOpen(!open)}><Bell />{n > 0 && <span className="bell-badge">{n > 99 ? '99+' : n}</span>}</button>
    {open && <div role="region" aria-label={t('bell.title')} className="bell-menu">
      <div className="bell-head">{t('bell.title')}</div>
      {items.length === 0 ? <p className="px-4 py-6 text-center text-sm text-slate-400">{t('bell.none')}</p>
        : <ul>{items.map((i) => <li key={i.key}><Link to={i.to} className="bell-item" onClick={() => setOpen(false)}><span className="bell-kind">{i.kind}</span><b>{i.title}</b><span>{i.sub}</span>{i.who && <span className="bell-who">{i.who}</span>}</Link></li>)}</ul>}
    </div>}
  </div>;
}
