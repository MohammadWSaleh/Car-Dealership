import { describe, it, expect, beforeAll } from 'vitest';
const { makeApp } = require('./helpers');
let t;
beforeAll(() => { t = makeApp(); });

// Catalogue search box and extra sort orders (FR-CAT-01 / FR-CAT-02, NFR-LOC-01 for the Arabic words)
const find = async (qs) => { const r = await t.pub.get(`/catalogue/trims?${qs}`); expect(r.status).toBe(200); return r.body; };
const count = (where, ...args) => t.ctx.db.prepare(`SELECT COUNT(*) n FROM trims WHERE active = 1 AND ${where}`).get(...args).n;

describe('Catalogue search (FR-CAT-02)', () => {
  it('finds cars by brand, model or trim name, whatever the letter case', async () => {
    const byd = await find('q=byd'); expect(byd.length).toBe(count("brand = 'BYD'")); expect(byd.every((x) => x.brand === 'BYD')).toBe(true);
    const seal = await find('q=SEAL'); expect(seal.length).toBeGreaterThan(0); expect(seal.every((x) => x.model === 'Seal')).toBe(true);
  });
  it('every word must match: brand plus body type', async () => {
    const r = await find(`q=${encodeURIComponent('byd suv')}`);
    expect(r.length).toBe(count("brand = 'BYD' AND body_type = 'suv'")); expect(r.every((x) => x.brand === 'BYD' && x.body_type === 'suv')).toBe(true);
  });
  it('understands fuel and body words in Arabic and from the first three letters', async () => {
    const ar = await find(`q=${encodeURIComponent('كهربائية')}`);
    expect(ar.length).toBe(count("fuel_type = 'electric'")); expect(ar.every((x) => x.fuel_type === 'electric')).toBe(true);
    expect((await find('q=elec')).length).toBe(ar.length);
    const hyb = await find('q=hybrid'); expect(hyb.every((x) => ['hybrid', 'plug_in_hybrid'].includes(x.fuel_type))).toBe(true);
  });
  it('treats % and _ as plain characters and returns nothing for unknown words', async () => {
    expect(await find('q=%25')).toEqual([]); expect(await find('q=_')).toEqual([]); expect(await find('q=zzzzqq')).toEqual([]);
  });
  it('very long or odd input is accepted safely', async () => {
    expect((await t.pub.get(`/catalogue/trims?q=${'a'.repeat(500)}`)).status).toBe(200);
    expect((await t.pub.get(`/catalogue/trims?q=${encodeURIComponent("' OR 1=1 --")}`)).body).toEqual([]);
  });
  it('search combines with the other filters', async () => {
    const r = await find('q=byd&fuel_type=electric&max_price=36000');
    expect(r.every((x) => x.brand === 'BYD' && x.fuel_type === 'electric' && x.price_usd <= 36000)).toBe(true);
  });
});

describe('Catalogue sort orders (FR-CAT-01)', () => {
  it('range_desc lists the longest range first and cars without a range last', async () => {
    const r = await find('sort=range_desc'); const ranges = r.map((x) => x.range_km);
    const firstNull = ranges.findIndex((v) => v == null);
    const known = firstNull < 0 ? ranges : ranges.slice(0, firstNull);
    for (let i = 1; i < known.length; i++) expect(known[i - 1]).toBeGreaterThanOrEqual(known[i]);
    if (firstNull >= 0) expect(ranges.slice(firstNull).every((v) => v == null)).toBe(true);
  });
  it('newest lists the most recently added trims first', async () => {
    const ids = (await find('sort=newest')).map((x) => x.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
  });
  it('an unknown sort falls back to the default order instead of failing', async () => {
    expect((await find('sort=drop_table')).map((x) => x.id)).toEqual((await find('')).map((x) => x.id));
  });
});
