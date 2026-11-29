import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Head = ({ title, lead }) => <header className="max-w-2xl"><h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1><p className="mt-4 text-lg text-slate-300">{lead}</p></header>;
export function About() {
  const { t } = useTranslation();
  return <div className="space-y-14"><Head title={t('info.about_title')} lead={t('info.about_lead')} />
    <div className="grid gap-px overflow-hidden bg-white/10 md:grid-cols-3">{[1, 2, 3].map((n) => <div key={n} className="bg-[#111] p-8"><h2 className="text-lg font-semibold">{t(`info.about_${n}`)}</h2><p className="mt-3 text-sm leading-relaxed text-slate-400">{t(`info.about_${n}d`)}</p></div>)}</div>
    <Link to="/cars" className="st-btn st-btn-solid">{t('store.all_models')}</Link></div>;
}
export function Contact() {
  const { t } = useTranslation();
  const rows = [[t('info.contact_visit'), t('footer.address')], [t('info.contact_hours'), t('footer.hours')], [t('info.contact_phone'), '+961 1 234 567'], [t('info.contact_email'), 'sales@fsm.lb']];
  return <div className="space-y-12"><Head title={t('info.contact_title')} lead={t('info.contact_lead')} />
    <dl className="grid max-w-3xl gap-px overflow-hidden bg-white/10 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="bg-[#111] p-6"><dt className="text-xs font-semibold text-slate-400">{k}</dt><dd dir="auto" className="mt-2 text-base font-medium">{v}</dd></div>)}</dl>
    <Link to="/test-drive/manage" className="st-btn st-btn-solid">{t('info.contact_cta')}</Link></div>;
}
export function Support() {
  const { t } = useTranslation(); const [open, setOpen] = useState(1);
  return <div className="max-w-3xl space-y-10"><Head title={t('info.support_title')} lead={t('info.support_lead')} />
    <div className="divide-y divide-white/10 border-y border-white/10">{[1, 2, 3, 4, 5].map((n) => <div key={n}>
      <button type="button" aria-expanded={open === n} onClick={() => setOpen(open === n ? 0 : n)} className="flex w-full items-center justify-between gap-6 py-5 text-start text-base font-semibold transition hover:text-white">{t(`info.q${n}`)}<span aria-hidden="true" className="text-xl leading-none">{open === n ? '−' : '+'}</span></button>
      {open === n && <p className="pb-6 text-sm leading-relaxed text-slate-300">{t(`info.a${n}`)}</p>}</div>)}</div>
    <Link to="/contact" className="st-btn">{t('store.contact')}</Link></div>;
}
export function FindStore() {
  const { t } = useTranslation();
  return <div className="space-y-12"><Head title={t('info.store_title')} lead={t('info.store_lead')} />
    <div className="grid gap-px overflow-hidden bg-white/10 lg:grid-cols-[1.2fr_1fr]">
      <div className="grid min-h-[280px] place-content-center bg-[#161616] p-10 text-center"><div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-white/30" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg></div><h2 className="text-xl font-semibold">{t('info.store_name')}</h2><p dir="auto" className="mt-2 text-slate-300">{t('footer.address')}</p></div>
      <div className="space-y-5 bg-[#111] p-8"><div><div className="text-xs font-semibold text-slate-400">{t('info.contact_hours')}</div><p className="mt-2">{t('footer.hours')}</p></div><p className="text-sm text-slate-400">{t('info.store_note')}</p><Link to="/test-drive/manage" className="st-btn st-btn-solid">{t('info.store_cta')}</Link></div></div></div>;
}
