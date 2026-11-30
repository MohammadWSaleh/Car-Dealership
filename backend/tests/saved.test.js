import { describe, it, expect, beforeAll } from 'vitest';
const { makeApp, staff } = require('./helpers');
let t, S;
beforeAll(async () => { t = makeApp(); S = await staff(t); });

// Saved cars and price-drop alerts (extends FR-CAT-01/03, FR-NOT-01, NFR-DAT-01)
const drops = (email, trimLabel) => t.ctx.db.prepare(`SELECT o.* FROM outbox o JOIN users u ON u.id = o.user_id WHERE u.email = ? AND o.template = 'price_drop'
  AND o.body LIKE ? ORDER BY o.id`).all(email, `%${trimLabel}%`);
const label = (id) => { const x = t.ctx.db.prepare('SELECT * FROM trims WHERE id = ?').get(id); return `${x.brand} ${x.model} ${x.name}`; };
async function newCustomer(email, extra = {}) {
  const r = await t.pub.post('/auth/register', { name: 'Saver', email, password: 'Str0ng!pass', consent_data: true, ...extra });
  expect(r.status).toBe(201); return t.as(r.body.token);
}

describe('Saved cars (FR-CAT extension)', () => {
  it('FR-CAT-01 a customer saves a car, sees it with its current price, and saving twice changes nothing', async () => {
    const c = await newCustomer('saver1@example.com'); const id = t.trimId('BYD', 'Dolphin');
    const r = await c.post('/me/saved', { trim_id: id }); expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ trim_id: id, alert: true, change_usd: 0 }); expect(r.body.price_usd).toBe(r.body.price_at_save);
    expect(r.body.price_lbp).toBe(t.ctx.settings.lbp(r.body.price_usd)); expect(r.body.availability).toHaveProperty('status');
    expect((await c.post('/me/saved', { trim_id: id })).status).toBe(200);
    const list = await c.get('/me/saved'); expect(list.status).toBe(200); expect(list.body.map((x) => x.trim_id)).toEqual([id]);
  });
  it('only logged-in customers can save; staff are refused and bad input is rejected', async () => {
    const id = t.trimId('BYD', 'Seal');
    expect((await t.pub.post('/me/saved', { trim_id: id })).status).toBe(401);
    expect((await S.c1.post('/me/saved', { trim_id: id })).status).toBe(403);
    expect((await S.mgr.get('/me/saved')).status).toBe(403);
    expect((await S.cust.post('/me/saved', { trim_id: 'abc' })).status).toBe(400);
    expect((await S.cust.post('/me/saved', { trim_id: 999999 })).status).toBe(404);
    expect((await S.cust.put(`/me/saved/${id}`, { alert: false })).status).toBe(404);
    expect((await S.cust.del(`/me/saved/${id}`)).status).toBe(404);
  });
  it('a customer sees only their own saved cars', async () => {
    const a = await newCustomer('saver-a@example.com'); const b = await newCustomer('saver-b@example.com');
    await a.post('/me/saved', { trim_id: t.trimId('BYD', 'Han') });
    expect((await b.get('/me/saved')).body).toEqual([]);
  });
  it('removing a saved car works and a car that is no longer sold cannot be saved', async () => {
    const c = await newCustomer('saver2@example.com'); const id = t.trimId('BYD', 'Tang');
    await c.post('/me/saved', { trim_id: id });
    expect((await c.del(`/me/saved/${id}`)).body).toEqual({ ok: true });
    expect((await c.get('/me/saved')).body).toEqual([]);
    const nt = await S.mgr.post('/catalogue/trims', { brand: 'Test', model: 'Retired', name: 'Base', body_type: 'sedan', fuel_type: 'electric', price_usd: 30000 });
    await S.mgr.put(`/catalogue/trims/${nt.body.id}`, { active: false });
    expect((await c.post('/me/saved', { trim_id: nt.body.id })).status).toBe(404);
  });
  it('at most 20 cars can be saved', async () => {
    const c = await newCustomer('saver3@example.com');
    const ids = []; for (let i = 0; i < 21; i++) ids.push((await S.mgr.post('/catalogue/trims', { brand: 'Test', model: `Limit ${i}`, name: 'Base', body_type: 'suv', fuel_type: 'electric', price_usd: 30000 + i })).body.id);
    for (const id of ids.slice(0, 20)) expect((await c.post('/me/saved', { trim_id: id })).status).toBe(201);
    const over = await c.post('/me/saved', { trim_id: ids[20] }); expect(over.status).toBe(400); expect(over.body.error.code).toBe('too_many_saved');
  });
});

describe('Price-drop alerts (FR-NOT-01)', () => {
  it('a price cut by the Sales Manager sends one alert in the customer language; a rise sends nothing', async () => {
    const c = await newCustomer('alert1@example.com', { language: 'ar' }); const id = t.trimId('BYD', 'Atto 3');
    const before = (await c.post('/me/saved', { trim_id: id })).body.price_usd;
    expect((await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: before + 1000 })).status).toBe(200);
    expect(drops('alert1@example.com', label(id))).toHaveLength(0);
    await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: before - 500 });
    const sent = drops('alert1@example.com', label(id)); expect(sent).toHaveLength(1);
    expect(sent[0].language).toBe('ar'); expect(sent[0].kind).toBe('transactional'); expect(sent[0].body).toMatch(/[؀-ۿ]/);
    const now = (await c.get('/me/saved')).body[0]; expect(now.change_usd).toBe(-500);
    await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: before }); // restore for the other tests
  });
  it('a new promotion on a saved car alerts; ending it and starting the same promotion again alerts again', async () => {
    const c = await newCustomer('alert2@example.com'); const id = t.trimId('BYD', 'Seal');
    const price = (await c.post('/me/saved', { trim_id: id })).body.price_usd;
    const p = await S.mgr.post('/catalogue/promotions', { trim_id: id, title_en: 'Seal week', promo_price_usd: price - 2000 }); expect(p.status).toBe(201);
    const sent = drops('alert2@example.com', label(id)); expect(sent).toHaveLength(1); expect(sent[0].body).toMatch(/2,000/);
    await S.mgr.del(`/catalogue/promotions/${p.body.id}`);
    expect(drops('alert2@example.com', label(id))).toHaveLength(1);
    const p2 = await S.mgr.post('/catalogue/promotions', { trim_id: id, title_en: 'Seal week again', promo_price_usd: price - 2000 });
    expect(drops('alert2@example.com', label(id))).toHaveLength(2);
    await S.mgr.del(`/catalogue/promotions/${p2.body.id}`);
  });
  it('switching the alert off stops messages but the saved price still updates', async () => {
    const c = await newCustomer('alert3@example.com'); const id = t.trimId('BYD', 'Han');
    const price = (await c.post('/me/saved', { trim_id: id })).body.price_usd;
    const off = await c.put(`/me/saved/${id}`, { alert: false }); expect(off.status).toBe(200); expect(off.body.alert).toBe(false);
    expect((await c.put(`/me/saved/${id}`, { alert: 'no' })).status).toBe(400);
    await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: price - 700 });
    expect(drops('alert3@example.com', label(id))).toHaveLength(0);
    await c.put(`/me/saved/${id}`, { alert: true });
    t.ctx.jobs.priceAlerts(); // the hourly job must not send the old drop once the alert is back on
    expect(drops('alert3@example.com', label(id))).toHaveLength(0);
    await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: price });
  });
  it('the hourly job catches a promotion that starts later', async () => {
    const c = await newCustomer('alert4@example.com'); const id = t.trimId('BYD', 'Dolphin');
    const price = (await c.post('/me/saved', { trim_id: id })).body.price_usd;
    const start = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const p = await S.mgr.post('/catalogue/promotions', { trim_id: id, title_en: 'Later', promo_price_usd: price - 1000, starts_on: start });
    expect(drops('alert4@example.com', label(id))).toHaveLength(0);
    t.clock.set(new Date(Date.now() + 4 * 86400000));
    try { expect(t.ctx.jobs.priceAlerts()).toBeGreaterThanOrEqual(1); } finally { t.clock.set(null); }
    expect(drops('alert4@example.com', label(id))).toHaveLength(1);
    await S.mgr.del(`/catalogue/promotions/${p.body.id}`);
  });
});

describe('Saved cars: privacy and reports', () => {
  it('NFR-DAT-01 saved cars are in the data export and removed on erasure', async () => {
    const r = await t.pub.post('/auth/register', { name: 'Leaving', email: 'leaving@example.com', password: 'Str0ng!pass', consent_data: true });
    const c = t.as(r.body.token); const id = t.trimId('BYD', 'Tang');
    await c.post('/me/saved', { trim_id: id });
    const ex = await c.post('/me/data-requests', { type: 'export' }); await S.admin.post(`/admin/data-requests/${ex.body.id}/complete`);
    const file = JSON.parse((await c.get(`/me/data-requests/${ex.body.id}/download`)).text);
    expect(file.saved_cars.map((x) => x.trim_id)).toEqual([id]);
    const er = await c.post('/me/data-requests', { type: 'erasure' }); await S.admin.post(`/admin/data-requests/${er.body.id}/complete`);
    expect(t.ctx.db.prepare('SELECT COUNT(*) n FROM saved_cars WHERE user_id = ?').get(r.body.user.id).n).toBe(0);
  });
  it('FR-REP the Sales Manager and General Manager see which cars are saved most; others cannot', async () => {
    const rep = await S.mgr.get('/reports/saved-cars'); expect(rep.status).toBe(200);
    expect(rep.body.length).toBeGreaterThan(0); expect(rep.body[0]).toHaveProperty('saves'); expect(rep.body[0]).toHaveProperty('car');
    for (let i = 1; i < rep.body.length; i++) expect(rep.body[i - 1].saves).toBeGreaterThanOrEqual(rep.body[i].saves);
    expect((await S.gm.get('/reports/saved-cars')).status).toBe(200);
    expect((await S.c1.get('/reports/saved-cars')).status).toBe(403);
    expect((await S.cust.get('/reports/saved-cars')).status).toBe(403);
  });
});
