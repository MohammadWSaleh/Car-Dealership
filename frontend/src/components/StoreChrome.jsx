import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useCompare } from './compare.jsx';
import { Logo } from './Logo.jsx';
import Dropdown from './Dropdown.jsx';
import { photoFor } from './CarImage.jsx';
import { isStaff } from '../utils.js';
import ApprovalBell from './ApprovalBell.jsx';

// One entry per model (the cheapest trim opens first), in the order BYD shows them.
const ORDER = ['Atto 3', 'Tang', 'Han', 'Dolphin', 'Seal'];
export function useModels() {
  const q = useQuery({ queryKey: ['trims', ''], queryFn: () => api.get('/catalogue/trims') });
  const by = {};
  (q.data || []).forEach((x) => { const k = x.model; if (!by[k] || x.price_usd < by[k].price_usd) by[k] = x; });
  const list = Object.values(by).sort((a, b) => (ORDER.indexOf(a.model) + 1 || 99) - (ORDER.indexOf(b.model) + 1 || 99));
  return { list, q };
}
const Caret = ({ open }) => <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;

/** Desktop menu with a hover/focus panel (models show their picture, like the BYD menu). */
function Menu({ label, children, active, wide }) {
  const [open, setOpen] = useState(false); const ref = useRef(null); const timer = useRef();
  const show = () => { clearTimeout(timer.current); setOpen(true); }; const hide = () => { timer.current = setTimeout(() => setOpen(false), 120); };
  useEffect(() => { const k = (e) => e.key === 'Escape' && setOpen(false); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
  return <div ref={ref} className="relative" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) hide(); }}>
    <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className={`st-link ${active ? 'st-link-on' : ''}`}>{label}<Caret open={open} /></button>
    {open && <div className={`st-panel ${wide ? 'st-panel-wide' : ''}`} onClick={() => setOpen(false)}>{children}</div>}
  </div>;
}

export function StoreHeader({ LangSwitch }) {
  const { t } = useTranslation(); const { user, logout } = useAuth(); const { ids } = useCompare(); const { pathname } = useLocation();
  const { list } = useModels(); const [open, setOpen] = useState(false); const [acc, setAcc] = useState('');
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  const services = [['/test-drive/manage', t('store.svc_test'), t('store.svc_test_d')], ['/trade-in', t('store.svc_trade'), t('store.svc_trade_d')], ['/ev-check', t('store.svc_ev'), t('store.svc_ev_d')], ['/compare', t('store.svc_compare'), t('store.svc_compare_d')]];
  const plain = [['/about', t('store.about')], ['/contact', t('store.contact')], ['/support', t('store.support')], ['/find-store', t('store.find_store')]];
  const link = ({ isActive }) => `st-link ${isActive ? 'st-link-on' : ''}`;
  const account = user ? <Dropdown className="st-btn" menuLabel={t('nav.account')} label={<><span className="avatar-sm" aria-hidden="true">{(user.name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span><span className="max-w-[7rem] truncate">{user.name.split(' ')[0]}</span></>}
    items={[{ to: isStaff(user) ? '/staff' : '/account', label: isStaff(user) ? t('nav.console') : t('nav.account') }, { divider: true }, { label: t('nav.logout'), danger: true, onClick: logout }]} />
    : <><Link className="st-btn" to="/login">{t('nav.login')}</Link><Link className="st-btn st-btn-solid" to="/register">{t('nav.register')}</Link></>;
  const cmpBadge = ids.length > 0 && <span className="ms-1 rounded-full bg-white px-1.5 text-[11px] font-semibold text-black">{ids.length}</span>;
  return <header className="store-header">
    <div className="store-header-in">
      <Link to="/home" className="logo-link shrink-0" aria-label={t('brand.name')}><Logo tone="light" size={32} className="text-[15px]" /></Link>
      <nav className="ms-8 hidden items-center gap-1 lg:flex" aria-label={t('a11y.main_nav')}>
        <Menu label={t('store.models')} active={pathname.startsWith('/cars')} wide>
          <div className="grid grid-cols-5 gap-2">{list.map((x) => <Link key={x.model} to={`/cars/${x.id}`} className="st-model"><img src={`/menu/${x.model.toLowerCase().replace(/[^a-z0-9]+/g, '')}.jpg`} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = photoFor(x); }} alt="" loading="lazy" /><span>BYD {x.model.toUpperCase()}</span></Link>)}</div>
          <div className="mt-3 border-t border-white/10 pt-3 text-end"><Link to="/cars" className="st-more">{t('store.all_models')} <span aria-hidden="true" className="rtl:rotate-180 inline-block">→</span></Link></div>
        </Menu>
        <Menu label={<>{t('store.services')}{cmpBadge}</>} active={['/test-drive', '/trade-in', '/ev-check', '/compare'].some((p) => pathname.startsWith(p))}>
          <ul className="w-72">{services.map(([to, a, b]) => <li key={to}><Link to={to} className="st-item"><b>{a}</b><span>{b}</span></Link></li>)}</ul>
        </Menu>
        {plain.map(([to, label]) => <NavLink key={to} to={to} className={link}>{label}</NavLink>)}
      </nav>
      <div className="ms-auto flex items-center gap-2"><ApprovalBell /><div className="hidden items-center gap-2 lg:flex"><LangSwitch />{account}</div>
        <button type="button" className="st-burger lg:hidden" aria-expanded={open} aria-controls="store-menu" aria-label={open ? t('store.close') : t('store.menu')} onClick={() => setOpen(!open)}><span /><span /><span /></button></div>
    </div>
    {open && <div id="store-menu" className="store-drawer lg:hidden">
      <nav aria-label={t('a11y.mobile_nav')} className="flex flex-col">
        {[['models', t('store.models')], ['services', t('store.services')]].map(([k, label]) => <div key={k} className="border-b border-white/10">
          <button type="button" aria-expanded={acc === k} onClick={() => setAcc(acc === k ? '' : k)} className="flex w-full items-center justify-between py-4 text-start text-base font-semibold">{label}<span aria-hidden="true" className="text-xl leading-none">{acc === k ? '−' : '+'}</span></button>
          {acc === k && <ul className="pb-3 ps-3">{k === 'models' ? <>{list.map((x) => <li key={x.model}><Link to={`/cars/${x.id}`} className="block py-2 text-sm text-slate-300">BYD {x.model}</Link></li>)}<li><Link to="/cars" className="block py-2 text-sm text-slate-300">{t('store.all_models')}</Link></li></>
            : services.map(([to, a]) => <li key={to}><Link to={to} className="block py-2 text-sm text-slate-300">{a}</Link></li>)}</ul>}</div>)}
        {plain.map(([to, label]) => <Link key={to} to={to} className="border-b border-white/10 py-4 text-base font-semibold">{label}</Link>)}
      </nav>
      <div className="mt-6 flex flex-wrap items-center gap-3"><LangSwitch />{account}</div>
    </div>}
  </header>;
}

export function StoreFooter({ LangSwitch }) {
  const { t } = useTranslation(); const { list } = useModels();
  const col = (title, rows) => <div><h2 className="mb-4 text-sm font-semibold text-white">{title}</h2><ul className="space-y-2.5">{rows.map(([to, label]) => <li key={to + label}><Link className="footer-link" to={to}>{label}</Link></li>)}</ul></div>;
  return <footer className="store-footer">
    <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 text-sm sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr] lg:px-10">
      <div><Logo tone="light" size={36} className="text-lg" /><p className="mt-4 max-w-[16rem] text-slate-400">{t('store.slogan')}</p></div>
      {col(t('store.models'), [...list.map((x) => [`/cars/${x.id}`, `BYD ${x.model}`]), ['/cars', t('store.all_models')]])}
      {col(t('store.services'), [['/test-drive/manage', t('store.svc_test')], ['/trade-in', t('store.svc_trade')], ['/ev-check', t('store.svc_ev')], ['/compare', t('store.svc_compare')]])}
      {col(t('store.about'), [['/about', t('store.about')], ['/find-store', t('store.find_store')], ['/contact', t('store.contact')]])}
      {col(t('store.support'), [['/support', t('store.support')], ['/account', t('nav.account')], ['/login', t('nav.login')]])}
    </div>
    <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-slate-400 lg:px-10">
      <div className="flex items-center gap-4"><LangSwitch up /><span>© {new Date().getFullYear()} {t('brand.name')}</span></div><span className="order-last w-full sm:order-none sm:w-auto sm:pe-44">{t('store.legal')}</span></div></div>
  </footer>;
}
