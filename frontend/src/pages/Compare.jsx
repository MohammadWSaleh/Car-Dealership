import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import CarImage from '../components/CarImage.jsx';
import { useCompare } from '../components/compare.jsx';
<<<<<<< HEAD
import { Loading } from '../components/ui.jsx';
=======
import { SaveButton } from '../components/Saved.jsx';
import { Loading, useToast } from '../components/ui.jsx';
>>>>>>> origin/main
import { Availability } from './Catalogue.jsx';
import { cx, dmy, lbp, monthlyPayment, num, usd } from '../utils.js';

// FR-CAT-05: up to three trims side by side.
// - the selection is kept in the address (/compare?ids=1,2,3), so a comparison can be shared or bookmarked
// - "Differences only" hides the rows where every car has the same value
// - the best value of each comparable row (lowest price, longest range, ...) is marked, never when all cars are equal
// - "Print" gives a clean black-on-white page (see @media print in index.css)

export const parseIds = (v) => [...new Set(String(v || '').split(',').map((s) => parseInt(s, 10)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 3);

// indexes of the cars holding the best value of a row; empty when fewer than two cars have a value or all values are equal
export function bestOf(values, better) {
  if (!better) return new Set();
  const nums = values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
  const known = nums.filter((v) => v != null);
  if (known.length < 2 || new Set(known).size < 2) return new Set();
  const target = better === 'low' ? Math.min(...known) : Math.max(...known);
  return new Set(nums.flatMap((v, i) => (v === target ? [i] : [])));
}
export const allSame = (texts) => texts.length > 1 && texts.every((x) => x === texts[0]);

const SPECS = [['engine'], ['power_hp', 'high'], ['transmission'], ['drivetrain'], ['seats', 'high'], ['trunk_l', 'high'], ['warranty_years', 'high']];
const TECH = [['range_km', 'high', (v) => `${num(v)} km`], ['battery_kwh', 'high', (v) => `${v} kWh`], ['l_per_100km', 'low', (v) => `${v} L`], ['kwh_per_100km', 'low', (v) => `${v} kWh`]];

// One description per row: label, text (used to spot equal rows), number (used to find the best value) and how to show it
export function compareRows(t, monthly) {
  const numOr = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const rows = [
    { key: 'price', label: t('compare.price'), better: 'low', num: (x) => x.price_usd, text: (x) => String(x.price_usd), show: (x) => <><b className="text-base">{usd(x.price_usd)}</b><div className="text-xs text-slate-500">≈ {lbp(x.price_lbp)}</div></> },
    { key: 'monthly', label: t('compare.monthly'), better: 'low', num: (x) => monthly(x), text: (x) => String(Math.round(monthly(x) ?? 0)), show: (x) => (monthly(x) != null ? <span className="font-semibold text-brand-700">{t('catalogue.per_month', { amount: usd(monthly(x)) })}</span> : '-') },
    { key: 'fuel', label: t('catalogue.fuel'), text: (x) => x.fuel_type, show: (x) => t(`fuel.${x.fuel_type}`) },
    { key: 'body', label: t('catalogue.body'), text: (x) => x.body_type, show: (x) => t(`body.${x.body_type}`, x.body_type) },
    { key: 'availability', label: t('compare.availability'), text: (x) => `${x.availability?.status}${x.availability?.count ?? ''}${x.availability?.expected_arrival ?? ''}`, show: (x) => <Availability a={x.availability} /> },
    ...SPECS.map(([k, better]) => ({ key: k, label: t(`spec.${k}`), better, has: (x) => x.specs?.[k] != null, num: (x) => numOr(x.specs?.[k]), text: (x) => String(x.specs?.[k] ?? '-'), show: (x) => (x.specs?.[k] != null ? String(x.specs[k]) : '-') })),
    ...TECH.map(([k, better, fmt]) => ({ key: k, label: t(`spec.${k}`), better, has: (x) => x[k] != null, num: (x) => numOr(x[k]), text: (x) => String(x[k] ?? '-'), show: (x) => (x[k] != null ? fmt(x[k]) : '-') })),
  ];
  return rows;
}

export default function Compare() {
  const { t } = useTranslation(); const cmp = useCompare(); const toast = useToast();
  const [sp, setSp] = useSearchParams(); const [diffOnly, setDiffOnly] = useState(sp.get('diff') === '1');
  const fromUrl = sp.get('ids');
  const ids = fromUrl != null ? parseIds(fromUrl) : cmp.ids; // the address wins, so a shared link shows the right cars at once
  const key = cmp.ids.join(',');
  // keep the address and the stored selection in step: a shared link replaces the selection once, then the selection drives the address
  const synced = useRef(false);
  useEffect(() => {
    if (!synced.current) { synced.current = true; if (fromUrl != null && parseIds(fromUrl).length && parseIds(fromUrl).join(',') !== key) { cmp.setAll(parseIds(fromUrl)); return; } }
    if ((sp.get('ids') || '') !== key) { const n = new URLSearchParams(sp); if (key) n.set('ids', key); else n.delete('ids'); setSp(n, { replace: true }); }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleDiff = (on) => { setDiffOnly(on); const n = new URLSearchParams(sp); if (on) n.set('diff', '1'); else n.delete('diff'); setSp(n, { replace: true }); };

  const q = useQuery({ queryKey: ['compare', ids.join(',')], enabled: ids.length > 0, queryFn: () => api.get(`/catalogue/compare?ids=${ids.join(',')}`) });
  const cfg = useQuery({ queryKey: ['finder-config'], queryFn: () => api.get('/catalogue/finder-config') });
  const monthly = (x) => (cfg.data ? monthlyPayment(x.price_usd, cfg.data.down_percent, cfg.data.term_months, cfg.data.rate_percent) : null);

  const share = async () => {
    const url = `${window.location.origin}/compare?ids=${ids.join(',')}`;
    try { await navigator.clipboard.writeText(url); toast(t('compare.link_copied')); } catch { window.prompt(t('compare.copy_this'), url); } // eslint-disable-line no-alert
  };

  if (!ids.length) return <div className="space-y-5"><h1 className="page-title">{t('nav.compare')}</h1>
    <div className="card text-center"><div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-3" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="grid aspect-[16/10] place-items-center rounded-xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500">+ {t('compare.slot')}</div>)}</div>
      <p className="mx-auto mt-5 max-w-lg text-sm text-slate-600">{t('compare.hint')}</p><Link className="btn-primary mt-4" to="/cars">{t('home.browse')}</Link></div></div>;

  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="page-title">{t('nav.compare')}</h1>
      <div className="no-print flex flex-wrap items-center gap-2">
        <label className="me-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={diffOnly} onChange={(e) => toggleDiff(e.target.checked)} />{t('compare.diff_only')}</label>
        <button type="button" className="btn-secondary btn-sm" onClick={share}>{t('compare.share')}</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => window.print()}>{t('compare.print')}</button>
        <button type="button" className="btn-secondary btn-sm" onClick={cmp.clear}>{t('common.reset')}</button>
      </div></div>
    <p className="print-only mb-3 text-xs">{t('brand.name')} · {t('compare.printed', { date: dmy(new Date()) })}</p>
    <Loading q={q}>{(list) => {
      const rows = compareRows(t, monthly).filter((r) => !r.has || list.some(r.has));
      const shown = diffOnly ? rows.filter((r) => !allSame(list.map(r.text))) : rows;
      const hidden = rows.length - shown.length;
      return <>
        <div className="tbl-wrap overflow-x-auto"><table className="min-w-full text-sm" aria-describedby="compare-legend">
          <thead><tr><th className="th w-40"><span className="sr-only">{t('compare.feature')}</span></th>{list.map((x) => <th key={x.id} scope="col" className="min-w-[14rem] p-3 text-start align-top">
            <div className="relative overflow-hidden rounded-lg"><CarImage trim={x} className="aspect-[16/10] w-full" /><span className="no-print absolute end-2 top-2"><SaveButton trim={x} floating /></span></div>
            <Link to={`/cars/${x.id}`} className="mt-2 block font-bold hover:text-brand-700">{x.brand} {x.model}</Link><div className="text-xs font-normal text-slate-500">{x.name}</div>
            <button type="button" className="no-print mt-1 text-xs font-semibold text-red-600 hover:underline" onClick={() => cmp.toggle(x.id)}>{t('compare.remove')}</button></th>)}
            {list.length < 3 && <th className="no-print min-w-[12rem] p-3 align-top"><Link to="/cars" className="grid aspect-[16/10] place-items-center rounded-lg border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 hover:border-brand-500 hover:text-brand-700">+ {t('compare.slot')}</Link></th>}</tr></thead>
          <tbody className="divide-y divide-slate-100">{shown.map((r) => {
            const best = bestOf(list.map((x) => r.num?.(x)), r.better);
            return <tr key={r.key} className="odd:bg-slate-50/60"><th scope="row" className="td sticky start-0 z-[1] w-40 bg-inherit text-start font-semibold text-slate-600">{r.label}</th>
              {list.map((x, i) => <td key={x.id} className={cx('td', best.has(i) && 'cmp-best')}>{r.show(x)}{best.has(i) && <span className="ms-2 inline-block rounded-full bg-emerald-600 px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-white">{t('compare.best')}</span>}</td>)}
              {list.length < 3 && <td className="no-print td" />}</tr>; })}
          </tbody></table></div>
        <p id="compare-legend" className="mt-2 text-xs text-slate-500">{t('compare.legend')}{hidden > 0 && ` ${t('compare.hidden_rows', { count: hidden })}`}</p>
      </>; }}</Loading></div>;
}
