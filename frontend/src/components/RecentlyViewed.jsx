import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import CarImage from './CarImage.jsx';
import { usd } from '../utils.js';

// Recently viewed cars: the last six car pages opened in this browser (nothing is sent to the server; no personal data).
const KEY = 'fsm_recent'; const MAX = 6; const EVENT = 'fsm:recent';
export function readRecent() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((n) => Number.isInteger(n) && n > 0).slice(0, MAX) : []; } catch { return []; }
}
function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage unavailable */ } window.dispatchEvent(new Event(EVENT)); }
export function rememberViewed(id) { const n = Number(id); if (!Number.isInteger(n) || n <= 0) return; write([n, ...readRecent().filter((x) => x !== n)].slice(0, MAX)); }
export function clearRecent() { write([]); }

export function useRecent() {
  const [ids, setIds] = useState(readRecent);
  useEffect(() => { const on = () => setIds(readRecent()); window.addEventListener(EVENT, on); window.addEventListener('storage', on); return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); }; }, []);
  return ids;
}

export default function RecentlyViewed({ exclude }) {
  const { t } = useTranslation(); const ids = useRecent().filter((id) => id !== Number(exclude));
  // same list the catalogue loads first, so this usually comes from the cache
  const all = useQuery({ queryKey: ['trims', ''], queryFn: () => api.get('/catalogue/trims'), enabled: ids.length > 0 });
  const byId = new Map((all.data || []).map((x) => [x.id, x]));
  const cars = ids.map((id) => byId.get(id)).filter(Boolean); // a car taken off sale simply drops out
  if (!cars.length) return null;
  return <section className="mt-10" aria-labelledby="recent-h">
    <div className="mb-3 flex items-baseline justify-between gap-3"><h2 id="recent-h" className="text-lg font-bold">{t('recent.title')}</h2><button type="button" className="text-xs font-semibold text-slate-500 underline hover:text-slate-800" onClick={clearRecent}>{t('recent.clear')}</button></div>
    <ul className="flex snap-x gap-3 overflow-x-auto pb-2">{cars.map((x) => <li key={x.id} className="w-56 shrink-0 snap-start">
      <Link to={`/cars/${x.id}`} className="card card-hover block overflow-hidden !p-0"><CarImage trim={x} className="aspect-[16/10] w-full" />
        <div className="p-3"><div className="truncate text-sm font-bold">{x.brand} {x.model}</div><div className="truncate text-xs text-slate-500">{x.name}</div><div className="mt-1 text-sm font-semibold">{usd(x.price_usd)}</div></div></Link></li>)}</ul>
  </section>;
}
