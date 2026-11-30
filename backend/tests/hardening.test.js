import { describe, it, expect } from 'vitest';
const { execFileSync } = require('child_process');
const path = require('path');
const { makeApp, staff } = require('./helpers');

const cfg = path.join(__dirname, '..', 'src', 'config.js');
const load = (env) => { try { execFileSync(process.execPath, ['-e', `require(${JSON.stringify(cfg)})`], { env: { PATH: process.env.PATH, ...env }, stdio: 'pipe' }); return 'ok'; } catch (e) { return String(e.stderr); } };

let _shared; const app = () => (process.env.SYSTEM_URL ? (_shared ||= makeApp()) : makeApp());
let seq = 0; const uniq = (n) => `${n}.${process.pid}.${Date.now().toString(36)}.${++seq}@example.com`;

describe('security hardening', () => {
  it('refuses a production start without real secrets', () => {
    expect(load({ NODE_ENV: 'production' })).toMatch(/JWT_SECRET must be set/);
    expect(load({ NODE_ENV: 'production', JWT_SECRET: 'dev-only-secret-change-in-production', DOC_KEY: 'x'.repeat(20) })).toMatch(/JWT_SECRET must be set/);
    expect(load({ NODE_ENV: 'production', JWT_SECRET: 'a'.repeat(32) })).toMatch(/DOC_KEY must be set/);
    expect(load({ NODE_ENV: 'production', JWT_SECRET: 'a'.repeat(32), DOC_KEY: 'b'.repeat(32) })).toBe('ok');
    expect(load({ NODE_ENV: 'development' })).toBe('ok');
  });

  it('CSV exports neutralise spreadsheet formulas in customer-controlled text', async () => {
    const t = app(); const S = await staff(t);
    const lead = await S.c1.post('/leads', { name: '=HYPERLINK("http://evil.example","x")', email: uniq('f'), phone: '+96171000001', trim_id: t.trimId('BYD', 'Atto 3'), consent_data: true, source: 'walk_in' });
    expect(lead.status).toBe(201);
    const q = await S.c1.post(`/deals/${lead.body.id}/quotation`, { accessory_ids: [] }); expect(q.status).toBeLessThan(300);
    const p = await S.c1.post('/payments', { deal_id: lead.body.id, kind: 'deposit', amount: 500, currency: 'USD', method: 'cash' }); expect(p.status).toBe(201);
    const csv = (await S.acc.get('/payments/export.csv')).text;
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).not.toMatch(/(^|,)"?=HYPERLINK/m);
  });

  it('a password change signs out other sessions; an admin reset does too', async () => {
    const t = app(); const S = await staff(t);
    const email = uniq('rev');
    const r = await t.pub.post('/auth/register', { name: 'Rev', email, password: 'Str0ng!pass', consent_data: true });
    const old = r.body.token; const A = t.as(old);
    expect((await A.get('/auth/me')).status).toBe(200);
    const ch = await A.put('/me', { current_password: 'Str0ng!pass', new_password: 'An0ther!pass' });
    expect(ch.status).toBe(200); expect(ch.body.token).toBeTruthy();
    expect((await A.get('/auth/me')).status).toBe(401);                      // the old token is dead
    expect((await t.as(ch.body.token).get('/auth/me')).status).toBe(200);    // the fresh one works
    const uid = r.body.user.id;
    expect((await S.admin.post(`/admin/users/${uid}/reset-password`, { password: 'Admin!reset1' })).status).toBe(200);
    expect((await t.as(ch.body.token).get('/auth/me')).status).toBe(401);
  });

  it('a walk-in buyer gets a random temporary password that must be changed before anything else', async () => {
    const WALK = uniq('walkin');
    const t = app(); const S = await staff(t);
    const lead = await S.c1.post('/leads', { name: 'Walk In', email: WALK, phone: '+96171000002', trim_id: t.trimId('BYD', 'Atto 3'), consent_data: true, source: 'walk_in' });
    const deal = t.ctx.db.prepare('SELECT * FROM deals WHERE id = ?').get(lead.body.id);
    t.ctx.core.ensureCustomerAccount(deal);
    const body = t.ctx.db.prepare("SELECT body FROM outbox WHERE body LIKE '%Temporary password%' ORDER BY id DESC").get().body;
    const temp = /Temporary password: ([A-Z0-9]+)/.exec(body)[1];
    expect(temp).toHaveLength(14);
    const login = await t.pub.post('/auth/login', { email: WALK, password: temp });
    expect(login.status).toBe(200); expect(login.body.user.must_change_password).toBe(true);
    const C = t.as(login.body.token);
    const blocked = await C.get('/me/overview'); expect(blocked.status).toBe(403); expect(blocked.body.error.code).toBe('password_change_required');
    expect((await C.get('/auth/me')).status).toBe(200);
    const ch = await C.put('/me', { current_password: temp, new_password: 'Mine!2026pass' });
    expect(ch.status).toBe(200); expect(ch.body.user.must_change_password).toBe(false);
    expect((await t.as(ch.body.token).get('/me/overview')).status).toBe(200);
  });

  it('random codes come from a cryptographic source', () => {
    const { randomCode } = require('../src/util');
    const seen = new Set(Array.from({ length: 500 }, () => randomCode(8)));
    expect(seen.size).toBe(500); [...seen].forEach((c) => expect(c).toMatch(/^[A-HJKMNP-Z2-9]{8}$/));
  });
});

describe('security hardening (2)', () => {
  it('price changes of more than 50% need confirmation, in the editor and in the CSV import', async () => {
    const t = app(); const S = await staff(t);
    const id = t.trimId('BYD', 'Atto 3'); const cur = t.ctx.db.prepare('SELECT price_usd FROM trims WHERE id = ?').get(id).price_usd;
    const bad = await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: cur * 3 });
    expect(bad.status).toBe(409); expect(bad.body.error.code).toBe('price_change_needs_confirmation');
    expect((await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: Math.round(cur * 1.05) })).status).toBe(200);
    expect((await S.mgr.put(`/catalogue/trims/${id}/price`, { price_usd: cur * 3, confirm: true })).status).toBe(200);
    const name = t.ctx.db.prepare('SELECT name FROM trims WHERE id = ?').get(id).name;
    const csv = Buffer.from(`brand,model,trim,price_usd\nBYD,Atto 3,${name},1\n`);
    const imp = await S.mgr.raw('post', '/inventory/import?type=prices').attach('file', csv, { filename: 'p.csv', contentType: 'text/csv' });
    expect(imp.body.rejected[0].reason).toBe('price_change_over_50_percent');
    expect(imp.body.imported).toBe(0);
  });

  it.skipIf(!!process.env.SYSTEM_URL)('public form posts are rate limited per IP; reads are not', async () => {
    const request = require('supertest'); const { createApp } = require('../src/app'); const os = require('os'); const fs = require('fs'); const path = require('path');
    const { app } = createApp({ dbPath: ':memory:', rateLimit: true, config: { publicPostLimit: 3, uploadDir: fs.mkdtempSync(path.join(os.tmpdir(), 'u-')), backupDir: fs.mkdtempSync(path.join(os.tmpdir(), 'b-')) } });
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await request(app).post('/api/leads').send({})).status);
    expect(codes.slice(0, 3)).not.toContain(429); expect(codes.slice(3)).toEqual([429, 429]);
    expect((await request(app).get('/api/health')).status).toBe(200);
  });

  it('consultants can read a licence scan only while the booking is active; reads are audited', async () => {
    const t = app(); const S = await staff(t);
    const trim = t.trimId('BYD', 'Atto 3');
    const d = new Date(); d.setDate(d.getDate() + 4); if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    const p2 = (n) => String(n).padStart(2, '0'); const slot = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} 11:00`;
    const LIC = uniq('lic');
    const td = (await t.pub.post('/testdrives', { trim_id: trim, slot_start: slot, contact: { name: 'Lic', email: LIC, phone: '+96171000003', consent_data: true } })).body;
    expect(td.id).toBeTruthy();
    await t.api.post(`/api/testdrives/${td.id}/license`).field('code', td.code).field('email', LIC).attach('file', t.PDF, { filename: 'l.pdf', contentType: 'application/pdf' });
    const doc = t.ctx.db.prepare("SELECT id FROM documents WHERE kind = 'license' ORDER BY id DESC").get();
    expect((await S.c1.raw('get', `/documents/${doc.id}`)).status).toBe(200);
    expect(t.ctx.db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action = 'document_read'").get().c).toBeGreaterThan(0);
    t.ctx.db.prepare("UPDATE test_drives SET status = 'completed' WHERE id = ?").run(td.id);
    expect((await S.c1.raw('get', `/documents/${doc.id}`)).status).toBe(403);
    expect((await S.mgr.raw('get', `/documents/${doc.id}`)).status).toBe(200);
  });
});
