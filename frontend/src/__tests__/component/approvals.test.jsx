// COMPONENT TESTS: the approvals bell and the approve / reject buttons (API and login mocked).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/index.js';

const auth = { user: null, loading: false, setLanguage: vi.fn(), setUser: vi.fn() };
vi.mock('../../auth.jsx', () => ({ useAuth: () => auth, AuthProvider: ({ children }) => children }));
const get = vi.fn();
vi.mock('../../api.js', () => ({ api: { get: (...a) => get(...a), post: vi.fn(), put: vi.fn(), del: vi.fn(), patch: vi.fn(), upload: vi.fn(), open: vi.fn() }, getToken: () => null, setToken: vi.fn() }));
const { default: ApprovalBell } = await import('../../components/ApprovalBell.jsx');
const { ApprovalActions } = await import('../../components/ui.jsx');

const mount = (ui) => render(<I18nextProvider i18n={i18n}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider></I18nextProvider>);
const PENDING = { total: 2, exceptions: [{ id: 1, deal_id: 7, contact_name: 'Rita', description: 'Custom wrap', price_usd: 500, requested_by_name: 'Layla Mansour' }], refunds: [{ id: 9, deal_id: 8, contact_name: 'Sami', amount: 1000, currency: 'USD', amount_usd: 1000, reason: 'Changed mind', requested_by_name: 'Hassan Daher' }] };
beforeEach(() => { vi.clearAllMocks(); i18n.changeLanguage('en'); });

describe('approvals bell', () => {
  it('is hidden for people who cannot approve anything', () => {
    auth.user = { role: 'sales_consultant' }; mount(<ApprovalBell />);
    expect(screen.queryByRole('button')).toBeNull(); expect(get).not.toHaveBeenCalled();
  });
  it('shows the number waiting and lists each item with a link to where it is decided', async () => {
    auth.user = { role: 'sales_manager' }; get.mockResolvedValue(PENDING); mount(<ApprovalBell />);
    expect(await screen.findByText('2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Waiting for your approval')).toBeTruthy();
    expect(screen.getByText('#7 Rita').closest('a').getAttribute('href')).toBe('/staff/exceptions');
    expect(screen.getByText('#8 Sami').closest('a').getAttribute('href')).toBe('/staff/payments?status=pending_approval');
  });
  it('says so when nothing is waiting and shows no number', async () => {
    auth.user = { role: 'sales_manager' }; get.mockResolvedValue({ total: 0, exceptions: [], refunds: [] }); mount(<ApprovalBell />);
    await waitFor(() => expect(get).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Nothing is waiting for your approval.')).toBeTruthy();
  });
});

describe('approve and reject buttons', () => {
  it('approves in one click without asking for a reason', () => {
    const onApprove = vi.fn(); mount(<ApprovalActions onApprove={onApprove} onReject={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' })); expect(onApprove).toHaveBeenCalledTimes(1); expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('asks for a reason when rejecting and sends it trimmed', async () => {
    const onReject = vi.fn().mockResolvedValue(true); mount(<ApprovalActions onApprove={vi.fn()} onReject={onReject} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    const dialog = screen.getByRole('dialog'); const send = dialog.querySelector('button.btn-danger'); expect(send.disabled).toBe(true);
    fireEvent.change(dialog.querySelector('textarea'), { target: { value: '  Too expensive  ' } }); expect(send.disabled).toBe(false);
    fireEvent.click(send); await waitFor(() => expect(onReject).toHaveBeenCalledWith('Too expensive'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
