import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import ChatWidget from './ChatWidget.jsx';
import Dropdown from './Dropdown.jsx';
import { StoreFooter, StoreHeader } from './StoreChrome.jsx';
import { arabicDigits } from '../utils.js';

const Globe = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z" /></svg>;
export function LangSwitch({ up }) {
  const { t, i18n } = useTranslation(); const { setLanguage } = useAuth(); const ar = i18n.language === 'ar';
  const toggleDigits = () => { try { localStorage.setItem('fsm_digits', arabicDigits() ? 'latin' : 'ar'); } catch { /* ignore */ } window.location.reload(); };
  const items = [{ label: 'English', active: !ar, onClick: () => setLanguage('en'), hint: !ar && <span aria-hidden="true">✓</span> }, { label: 'العربية', active: ar, onClick: () => setLanguage('ar'), hint: ar && <span aria-hidden="true">✓</span> }];
  if (ar) items.push({ divider: true }, { label: arabicDigits() ? 'Latin 123' : 'أرقام عربية ١٢٣', onClick: toggleDigits });
  return <Dropdown label={ar ? 'العربية' : 'English'} icon={<Globe />} items={items} menuLabel={t('nav.language')} up={up} />;
}
export default function Layout() {
  const { t } = useTranslation(); const { pathname, key } = useLocation(); const navType = useNavigationType();
  const staffArea = pathname.startsWith('/staff');
  const bleed = pathname === '/home' || /^\/cars\/\d+/.test(pathname);
  // smooth navigation: new pages open at the top, Back/Forward restores where the visitor was, focus moves to the content
  const positions = useRef({}); const keyRef = useRef(key); const first = useRef(true);
  useEffect(() => { const on = () => { positions.current[keyRef.current] = window.scrollY; }; window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);
  useEffect(() => {
    keyRef.current = key;
    const y = navType === 'POP' ? positions.current[key] || 0 : 0;
    window.scrollTo({ top: y, behavior: 'instant' });
    if (first.current) first.current = false; else document.getElementById('main')?.focus({ preventScroll: true });
  }, [key, navType]);
  return (
    <div className={`flex min-h-screen flex-col overflow-x-clip store ${staffArea ? 'store-light' : 'theme-dark'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black focus:shadow-lg">{t('a11y.skip')}</a>
      <StoreHeader LangSwitch={LangSwitch} />
      <main id="main" tabIndex={-1} className={`mx-auto w-full flex-1 outline-none ${staffArea ? 'max-w-[1400px] px-6 pb-10 pt-[89px] lg:px-10' : bleed ? 'pt-[65px]' : 'max-w-7xl px-6 pb-10 pt-[104px] lg:px-10'}`}><div key={/^\/(staff|account)/.test(pathname) ? pathname.split('/')[1] : pathname} className="page-in"><Outlet /></div></main>
      <StoreFooter LangSwitch={LangSwitch} />
      <ChatWidget />
    </div>
  );
}
