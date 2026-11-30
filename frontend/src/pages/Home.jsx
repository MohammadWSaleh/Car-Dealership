import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { photoFor } from '../components/CarImage.jsx';
import { useModels } from '../components/StoreChrome.jsx';
import { Reveal } from '../components/Reveal.jsx';
import { usd } from '../utils.js';

const slug = (m) => m.toLowerCase().replace(/[^a-z0-9]+/g, '');
// Full-screen model slides, one after the other (same idea as the BYD Lebanon home page).
function Slide({ x, first }) {
  const { t } = useTranslation(); const [src, setSrc] = useState(`/slides/${slug(x.model)}.jpg`);
  return <section id={`m-${slug(x.model)}`} className="slide" aria-label={`BYD ${x.model}`}>
    <img src={src} alt="" className="slide-img" width="1920" height="1080" fetchpriority={first ? 'high' : 'auto'} loading={first ? 'eager' : 'lazy'} onError={() => setSrc(photoFor(x))} />
    <div className="slide-shade" aria-hidden="true" />
    <div className="slide-copy"><h1 className="slide-title">BYD {x.model}</h1><p className="slide-lead">{t('store.from', { price: usd(x.price_usd) })}</p></div>
    <Link to={`/cars/${x.id}`} className="slide-btn">{t('store.explore')}</Link>
  </section>;
}
export default function Home() {
  const { t } = useTranslation(); const { list } = useModels(); const [on, setOn] = useState(0);
  // snap from slide to slide while the visitor is on this page only
  useEffect(() => { if (!list.length) return undefined; document.documentElement.classList.add('snap-home'); return () => document.documentElement.classList.remove('snap-home'); }, [list.length]);
  useEffect(() => {
    const els = [...document.querySelectorAll('.slide')]; if (!els.length || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setOn(els.indexOf(e.target)); }), { threshold: 0.6 });
    els.forEach((e) => io.observe(e)); return () => io.disconnect();
  }, [list.length]);
  const services = [['/test-drive/manage', t('store.svc_test'), t('store.svc_test_d')], ['/trade-in', t('store.svc_trade'), t('store.svc_trade_d')], ['/ev-check', t('store.svc_ev'), t('store.svc_ev_d')], ['/compare', t('store.svc_compare'), t('store.svc_compare_d')]];
  return <div>
    <h1 className="sr-only">{t('brand.name')}</h1>
    {list.map((x, i) => <Slide key={x.model} x={x} first={i === 0} />)}
    {list.length > 1 && <nav className="slide-dots" aria-label={t('store.models')}>{list.map((x, i) => <a key={x.model} href={`#m-${slug(x.model)}`} aria-label={t('store.slide', { name: `BYD ${x.model}` })} aria-current={on === i ? 'true' : undefined} className={on === i ? 'on' : ''} />)}</nav>}
    {list.length > 0 && <section className="slide-services"><div className="mx-auto max-w-7xl px-6 py-20 lg:px-10"><h2 className="text-center text-3xl font-semibold sm:text-4xl">{t('store.svc_title')}</h2>
      <div className="mt-12 grid gap-px overflow-hidden rounded-sm bg-white/10 sm:grid-cols-2 lg:grid-cols-4">{services.map(([to, a, b], i) => <Reveal key={to} delay={i * 80}><Link to={to} className="svc-tile"><h3 className="text-lg font-semibold">{a}</h3><p className="mt-2 text-sm text-slate-400">{b}</p><span className="mt-6 inline-block text-sm font-semibold rtl:rotate-180" aria-hidden="true">→</span></Link></Reveal>)}</div></div></section>}
  </div>;
}
