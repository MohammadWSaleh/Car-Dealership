import { useContext } from 'react';
import { QueryClientContext, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from './ui.jsx';
import { cx, errMsg } from '../utils.js';

// Saved cars with price-drop alerts. Only customers save cars; visitors are sent to sign in first and come back here.
export function useSaved() {
  const { user } = useAuth(); const qc = useQueryClient(); const toast = useToast(); const { t } = useTranslation();
  const isCustomer = user?.role === 'customer';
  const q = useQuery({ queryKey: ['saved'], queryFn: () => api.get('/me/saved'), enabled: isCustomer, staleTime: 30_000 });
  const ids = new Set((q.data || []).map((x) => x.trim_id));
  const done = () => qc.invalidateQueries({ queryKey: ['saved'] });
  const fail = (e) => toast(errMsg(e), 'err');
  const add = useMutation({ mutationFn: (id) => api.post('/me/saved', { trim_id: id }), onSuccess: () => { done(); toast(t('saved.added')); }, onError: fail });
  const remove = useMutation({ mutationFn: (id) => api.del(`/me/saved/${id}`), onSuccess: () => { done(); toast(t('saved.removed')); }, onError: fail });
  const alert = useMutation({ mutationFn: ({ id, on }) => api.put(`/me/saved/${id}`, { alert: on }), onSuccess: done, onError: fail });
  return {
    enabled: isCustomer, visitor: !user, list: q.data || [], query: q, has: (id) => ids.has(id), busy: add.isPending || remove.isPending,
    toggle: (id) => (ids.has(id) ? remove.mutate(id) : add.mutate(id)), remove: (id) => remove.mutate(id), setAlert: (id, on) => alert.mutate({ id, on }),
  };
}

const Heart = ({ filled }) => <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2.1 0 3.5 1.2 5.4 3.2 1.9-2 3.3-3.2 5.4-3.2 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z" /></svg>;

// Heart toggle. `floating` puts it over a photo; otherwise it is a normal button with a text label.
// Outside the app shell (no query client or auth provider, e.g. a card rendered on its own) there is nothing to save to.
export function SaveButton(props) {
  const qc = useContext(QueryClientContext); const auth = useAuth();
  return qc && auth ? <SaveToggle {...props} /> : null;
}
function SaveToggle({ trim, floating, className }) {
  const s = useSaved(); const { t } = useTranslation(); const nav = useNavigate(); const { pathname, search } = useLocation();
  if (!s.enabled && !s.visitor) return null; // staff do not save cars
  const on = s.has(trim.id); const name = `${trim.brand} ${trim.model}`;
  const click = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (s.visitor) { nav(`/login?next=${encodeURIComponent(pathname + search)}`); return; }
    s.toggle(trim.id);
  };
  const label = on ? t('saved.unsave', { car: name }) : t('saved.save', { car: name });
  if (floating) return <button type="button" onClick={click} disabled={s.busy} aria-pressed={on} aria-label={label} title={label}
    className={cx('grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white shadow ring-1 ring-white/30 backdrop-blur transition hover:scale-110 hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400', on && 'text-rose-400', className)}><Heart filled={on} /></button>;
  return <button type="button" onClick={click} disabled={s.busy} aria-pressed={on} className={cx('btn-secondary', className)}><span className={on ? 'text-rose-500' : ''}><Heart filled={on} /></span>{on ? t('saved.saved') : t('saved.save_short')}</button>;
}
