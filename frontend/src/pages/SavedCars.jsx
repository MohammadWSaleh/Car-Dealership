import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CarImage from '../components/CarImage.jsx';
import { useCompare } from '../components/compare.jsx';
import { useSaved } from '../components/Saved.jsx';
import { Badge, EmptyState, Loading, Price } from '../components/ui.jsx';
import { Availability } from './Catalogue.jsx';
import { dmy, usd } from '../utils.js';

// Account → Saved cars: current price against the price when saved, a price-drop alert switch per car, compare and remove.
export function PriceChange({ change }) {
  const { t } = useTranslation();
  if (!change) return <span className="text-xs text-slate-500">{t('saved.same_price')}</span>;
  return change < 0
    ? <Badge tone="green">{t('saved.down', { amount: usd(-change) })}</Badge>
    : <Badge tone="amber">{t('saved.up', { amount: usd(change) })}</Badge>;
}

export default function SavedCars() {
  const { t } = useTranslation(); const s = useSaved(); const cmp = useCompare();
  return <Loading q={s.query}>{(list) => list.length === 0
    ? <div className="card"><EmptyState title={t('saved.empty')} hint={t('saved.empty_hint')} action={<Link className="btn-primary" to="/cars">{t('home.browse')}</Link>} /></div>
    : <div className="space-y-4">
      <p className="text-sm text-slate-600">{t('saved.intro')}</p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((x) => {
        const inCompare = cmp.ids.includes(x.trim_id); const name = `${x.brand} ${x.model}`;
        return <li key={x.trim_id} className="card flex flex-col gap-3 overflow-hidden !p-0">
          <Link to={`/cars/${x.trim_id}`} className="block bg-white" aria-label={name}><CarImage trim={{ ...x, id: x.trim_id }} className="aspect-[16/10] w-full" /></Link>
          <div className="flex flex-1 flex-col gap-2 px-4 pb-4">
            <div><Link to={`/cars/${x.trim_id}`} className="font-bold hover:text-brand-700">{name}</Link><div className="text-sm text-slate-500">{x.name} · {t(`fuel.${x.fuel_type}`)}</div></div>
            <Price usd={x.price_usd} lbp={x.price_lbp} />
            <div className="flex flex-wrap items-center gap-2"><PriceChange change={x.change_usd} /><span className="text-xs text-slate-500">{t('saved.saved_on', { date: dmy(x.saved_at), price: usd(x.price_at_save) })}</span></div>
            {x.on_sale ? <Availability a={x.availability} /> : <Badge>{t('saved.not_on_sale')}</Badge>}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={x.alert} onChange={(e) => s.setAlert(x.trim_id, e.target.checked)} />{t('saved.alert')}</label>
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              <button type="button" className="btn-secondary btn-sm" disabled={!inCompare && cmp.full} onClick={() => cmp.toggle(x.trim_id)}>{inCompare ? t('detail.remove_compare') : t('detail.add_compare')}</button>
              <button type="button" className="btn-secondary btn-sm text-red-600" disabled={s.busy} onClick={() => s.remove(x.trim_id)} aria-label={t('saved.unsave', { car: name })}>{t('compare.remove')}</button>
            </div>
          </div></li>; })}</ul>
      {cmp.ids.length > 1 && <Link className="btn-primary" to="/compare">{t('saved.compare_now', { count: cmp.ids.length })}</Link>}
    </div>}</Loading>;
}
