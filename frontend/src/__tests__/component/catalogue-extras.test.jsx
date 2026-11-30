// COMPONENT TESTS: saved cars, the upgraded comparison, catalogue search and recently viewed (API and login mocked).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/index.js';
import { ToastProvider } from '../../components/ui.jsx';
import { CompareProvider } from '../../components/compare.jsx';

const auth = { user: null, loading: false, setLanguage: vi.fn(), setUser: vi.fn() };
vi.mock('../../auth.jsx', () => ({ useAuth: () => auth, AuthProvider: ({ children }) => children }));
const get = vi.fn(); const post = vi.fn(); const put = vi.fn(); const del = vi.fn();
vi.mock('../../api.js', () => ({ api: { get: (...a) => get(...a), post: (...a) => post(...a), put: (...a) => put(...a), del: (...a) => del(...a), patch: vi.fn(), upload: vi.fn(), open: vi.fn() }, getToken: () => null, setToken: () => {}, setUnauthorizedHandler: () => {}, ApiError: class extends Error {} }));
const { default: Compare, parseIds, bestOf, allSame } = await import('../../pages/Compare.jsx');
const { default: SavedCars } = await import('../../pages/SavedCars.jsx');
const { SaveButton } = await import('../../components/Saved.jsx');
const { SearchBox } = await import('../../pages/Catalogue.jsx');
const { readRecent, rememberViewed, clearRecent } = await import('../../components/RecentlyViewed.jsx');

function Where() { const l = useLocation(); return <div>AT {l.pathname}{l.search}</div>; }
const mount = (ui, path = '/') => render(<I18nextProvider i18n={i18n}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><ToastProvider><CompareProvider>
  <Routes><Route path="/login" element={<Where />} /><Route path="*" element={ui} /></Routes></CompareProvider></ToastProvider></MemoryRouter></QueryClientProvider></I18nextProvider>);

const SEAL = { id: 1, brand: 'BYD', model: 'Seal', name: 'Design', fuel_type: 'electric', body_type: 'sedan', price_usd: 41900, price_lbp: 1, availability: { status: 'in_stock', count: 2 }, specs: { power_hp: 313, seats: 5 }, range_km: 510 };
const HAN = { id: 2, brand: 'BYD', model: 'Han', name: 'Luxury', fuel_type: 'electric', body_type: 'sedan', price_usd: 45900, price_lbp: 1, availability: { status: 'in_stock', count: 2 }, specs: { power_hp: 517, seats: 5 }, range_km: 521 };
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear(); auth.user = null; i18n.changeLanguage('en');
  get.mockImplementation((p) => Promise.resolve(p.startsWith('/catalogue/compare') ? [SEAL, HAN] : p === '/catalogue/finder-config' ? { rate_percent: 8, term_months: 60, down_percent: 20 } : []));
  post.mockResolvedValue({}); put.mockResolvedValue({}); del.mockResolvedValue({ ok: true });
});

describe('FR-CAT-05 comparison helpers', () => {
  it('reads car ids from a shared link: numbers only, no repeats, at most three', () => {
    expect(parseIds('3,1,3,x,-2,7,9')).toEqual([3, 1, 7]); expect(parseIds('')).toEqual([]); expect(parseIds(null)).toEqual([]);
  });
  it('marks the best value only when cars differ', () => {
    expect([...bestOf([41900, 45900], 'low')]).toEqual([0]); expect([...bestOf([510, 521, null], 'high')]).toEqual([1]);
    expect([...bestOf([5, 5], 'high')]).toEqual([]); expect([...bestOf([5, null], 'high')]).toEqual([]); expect([...bestOf([1, 2], undefined)]).toEqual([]);
    expect([...bestOf([300, 300, 200], 'high')]).toEqual([0, 1]);
  });
  it('spots rows where all cars are the same', () => { expect(allSame(['a', 'a'])).toBe(true); expect(allSame(['a', 'b'])).toBe(false); expect(allSame(['a'])).toBe(false); });
});

describe('FR-CAT-05 comparison page', () => {
  it('opens the cars of a shared link, marks the best values and can hide identical rows', async () => {
    mount(<Compare />, '/compare?ids=1,2');
    expect(await screen.findByText('BYD Seal')).toBeTruthy(); expect(screen.getByText('BYD Han')).toBeTruthy();
    expect(get).toHaveBeenCalledWith('/catalogue/compare?ids=1,2');
    const row = (name) => screen.getByRole('rowheader', { name }).closest('tr');
    const cells = (name) => within(row(name)).getAllByRole('cell');
    expect(within(cells('Price')[0]).getByText('Best')).toBeTruthy(); expect(within(cells('Price')[1]).queryByText('Best')).toBeNull();
    expect(within(cells('Range')[1]).getByText('Best')).toBeTruthy();
    expect(within(row('Seats')).queryByText('Best')).toBeNull(); // both have 5 seats
    fireEvent.click(screen.getByRole('checkbox', { name: 'Differences only' }));
    expect(screen.queryByRole('rowheader', { name: 'Seats' })).toBeNull(); expect(screen.queryByRole('rowheader', { name: 'Fuel type' })).toBeNull();
    expect(screen.getByRole('rowheader', { name: 'Price' })).toBeTruthy(); expect(screen.getByText(/rows where the cars are the same are hidden/)).toBeTruthy();
  });
  it('copies a link that opens the same comparison', async () => {
    const writeText = vi.fn().mockResolvedValue(); Object.assign(navigator, { clipboard: { writeText } });
    mount(<Compare />, '/compare?ids=1,2'); await screen.findByText('BYD Seal');
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/compare?ids=1,2`));
  });
  it('shows the empty state with a way to the catalogue when nothing is selected', () => {
    mount(<Compare />, '/compare'); expect(screen.getByRole('link', { name: /browse|cars/i })).toBeTruthy(); expect(get).not.toHaveBeenCalledWith(expect.stringMatching(/compare\?/));
  });
});

describe('Saved cars', () => {
  it('a visitor who taps the heart is sent to sign in and brought back afterwards', () => {
    mount(<SaveButton trim={SEAL} floating />, '/cars?fuel_type=electric');
    fireEvent.click(screen.getByRole('button', { name: 'Save BYD Seal' }));
    expect(screen.getByText(`AT /login?next=${encodeURIComponent('/cars?fuel_type=electric')}`)).toBeTruthy();
  });
  it('a customer saves a car with one tap', async () => {
    auth.user = { role: 'customer', name: 'K' }; mount(<SaveButton trim={SEAL} />);
    const btn = await screen.findByRole('button', { name: /Save/ }); expect(btn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(btn); await waitFor(() => expect(post).toHaveBeenCalledWith('/me/saved', { trim_id: 1 }));
  });
  it('staff do not see the save button', () => { auth.user = { role: 'sales_consultant', name: 'C' }; mount(<SaveButton trim={SEAL} floating />); expect(screen.queryByRole('button')).toBeNull(); });
  it('the saved list shows the price change and the alert switch', async () => {
    auth.user = { role: 'customer', name: 'K' };
    get.mockImplementation((p) => Promise.resolve(p === '/me/saved' ? [{ trim_id: 1, brand: 'BYD', model: 'Seal', name: 'Design', fuel_type: 'electric', body_type: 'sedan', image_url: null, price_usd: 39900, price_lbp: 1, price_at_save: 41900, change_usd: -2000, alert: true, on_sale: true, availability: { status: 'in_stock', count: 1 }, saved_at: '2026-11-20T10:00:00Z' }] : []));
    mount(<SavedCars />, '/account/saved');
    expect(await screen.findByText('$2,000 cheaper')).toBeTruthy(); expect(screen.getByText(/Saved on 20\/11\/2026/)).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Message me when the price drops' }));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/me/saved/1', { alert: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove BYD Seal from saved cars' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/me/saved/1'));
  });
  it('an empty list explains how to save a car', async () => {
    auth.user = { role: 'customer', name: 'K' }; mount(<SavedCars />, '/account/saved');
    expect(await screen.findByText('No saved cars yet')).toBeTruthy();
  });
});

describe('Catalogue search box and recently viewed', () => {
  it('searches after a short pause, or at once on Enter', async () => {
    const onSearch = vi.fn(); mount(<SearchBox value="" onSearch={onSearch} />);
    const box = screen.getByRole('searchbox'); fireEvent.change(box, { target: { value: ' seal ' } });
    expect(onSearch).not.toHaveBeenCalled(); await waitFor(() => expect(onSearch).toHaveBeenCalledWith('seal'));
    onSearch.mockClear(); fireEvent.change(box, { target: { value: 'han' } }); fireEvent.submit(box.closest('form'));
    expect(onSearch).toHaveBeenCalledWith('han');
  });
  it('remembers the last six cars opened, newest first, without repeats', () => {
    [1, 2, 3, 2, 4, 5, 6, 7, 8].forEach(rememberViewed); expect(readRecent()).toEqual([8, 7, 6, 5, 4, 2]);
    rememberViewed('abc'); expect(readRecent()).toEqual([8, 7, 6, 5, 4, 2]);
    clearRecent(); expect(readRecent()).toEqual([]);
    localStorage.setItem('fsm_recent', '{broken'); expect(readRecent()).toEqual([]);
  });
});

describe('NFR-USA-01 / FR-ACC-05 Arabic', () => {
  it('the comparison and the saved button speak Arabic', async () => {
    await i18n.changeLanguage('ar'); mount(<Compare />, '/compare?ids=1,2');
    expect((await screen.findAllByText('الأفضل')).length).toBeGreaterThan(0); // wait for the cars to load
    expect(screen.getByRole('checkbox', { name: 'الفروقات فقط' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /احفظ BYD/ }).length).toBe(2);
  });
});
