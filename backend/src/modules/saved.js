const express = require('express');
const clock = require('../clock');
const { bad, notFound, round2 } = require('../util');

// Saved cars and price-drop alerts (extends FR-CAT-01 / FR-CAT-03 and FR-NOT-01).
// A customer saves a trim from the catalogue. The final price at that moment is kept, and each time the final price
// (list price or an active promotion) falls below the last price seen, a "price_drop" message is sent in the customer's
// language and channel. The alert was asked for by the customer and can be switched off per car, so it is a
// transactional message, not marketing (FR-NOT-02).
const MAX_SAVED = 20;

module.exports = function saved(ctx) {
  const { db, auth, settings, core, notify, audit } = ctx;
  const r = express.Router();
  const CUSTOMER = auth.requireRole('customer');
  const MANAGERS = auth.requireRole('sales_manager', 'general_manager');

  const rowOf = (userId, trimId) => db.prepare('SELECT * FROM saved_cars WHERE user_id = ? AND trim_id = ?').get(userId, trimId);
  const photo = (t) => {
    const im = db.prepare('SELECT id FROM trim_images WHERE trim_id = ? ORDER BY position, id LIMIT 1').get(t.id);
    return im ? `/api/catalogue/images/${im.id}` : t.image_url;
  };
  function view(row) {
    const t = core.getTrim(row.trim_id);
    const price = round2(core.effectivePrice(t));
    return {
      trim_id: t.id, brand: t.brand, model: t.model, name: t.name, fuel_type: t.fuel_type, body_type: t.body_type, image_url: photo(t),
      price_usd: price, price_lbp: settings.lbp(price), price_at_save: row.price_at_save, change_usd: round2(price - row.price_at_save),
      alert: !!row.alert, on_sale: !!t.active, availability: core.availability(t.id), saved_at: row.created_at,
    };
  }
  const trimId = (v) => { const id = parseInt(v, 10); if (!Number.isInteger(id) || id <= 0) throw bad('invalid_trim', 'Choose a car'); return id; };

  r.get('/me/saved', CUSTOMER, (req, res) => {
    res.json(db.prepare('SELECT * FROM saved_cars WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(view));
  });

  r.post('/me/saved', CUSTOMER, (req, res) => {
    const b = req.body || {};
    const id = trimId(b.trim_id);
    const t = core.getTrim(id);
    if (!t || !t.active) throw notFound('Trim');
    const existing = rowOf(req.user.id, id);
    if (existing) return res.json(view(existing)); // saving twice is harmless
    if (db.prepare('SELECT COUNT(*) c FROM saved_cars WHERE user_id = ?').get(req.user.id).c >= MAX_SAVED) throw bad('too_many_saved', `You can save at most ${MAX_SAVED} cars`, { max: MAX_SAVED });
    const price = round2(core.effectivePrice(t));
    db.prepare('INSERT INTO saved_cars(user_id,trim_id,price_at_save,last_price,alert,created_at) VALUES(?,?,?,?,?,?)')
      .run(req.user.id, id, price, price, b.alert === false ? 0 : 1, clock.iso());
    res.status(201).json(view(rowOf(req.user.id, id)));
  });

  r.put('/me/saved/:trimId', CUSTOMER, (req, res) => {
    const row = rowOf(req.user.id, trimId(req.params.trimId));
    if (!row) throw notFound('Saved car');
    const { alert } = req.body || {};
    if (typeof alert !== 'boolean') throw bad('invalid_alert', 'alert must be true or false');
    db.prepare('UPDATE saved_cars SET alert = ? WHERE id = ?').run(alert ? 1 : 0, row.id);
    res.json(view(rowOf(req.user.id, row.trim_id)));
  });

  r.delete('/me/saved/:trimId', CUSTOMER, (req, res) => {
    const info = db.prepare('DELETE FROM saved_cars WHERE user_id = ? AND trim_id = ?').run(req.user.id, trimId(req.params.trimId));
    if (!info.changes) throw notFound('Saved car');
    res.json({ ok: true });
  });

  // Interest report for the Sales Manager and General Manager: which cars customers save most (demand signal, FR-REP)
  r.get('/reports/saved-cars', MANAGERS, (req, res) => {
    const rows = db.prepare(`SELECT s.trim_id, COUNT(*) saves, SUM(s.alert) alerts_on FROM saved_cars s JOIN users u ON u.id = s.user_id
      WHERE u.active = 1 AND u.erased = 0 GROUP BY s.trim_id ORDER BY saves DESC, s.trim_id`).all();
    res.json(rows.map((x) => { const t = core.getTrim(x.trim_id); return { trim_id: x.trim_id, car: core.trimLabel(t), saves: x.saves, alerts_on: x.alerts_on, price_usd: round2(core.effectivePrice(t)), availability: core.availability(x.trim_id).status }; }));
  });

  // Price-drop check. Runs with the hourly jobs (so a promotion that starts later is caught) and right after the
  // Sales Manager changes a price or publishes a promotion. Returns the number of messages sent.
  ctx.jobs.priceAlerts = () => {
    const rows = db.prepare('SELECT s.* FROM saved_cars s JOIN users u ON u.id = s.user_id WHERE u.active = 1 AND u.erased = 0').all();
    const update = db.prepare('UPDATE saved_cars SET last_price = ? WHERE id = ?');
    let sent = 0;
    for (const s of rows) {
      const t = core.getTrim(s.trim_id);
      if (!t || !t.active) continue;
      const price = round2(core.effectivePrice(t));
      if (price === s.last_price) continue;
      if (price < s.last_price && s.alert) {
        const msg = notify.send({ userId: s.user_id, template: 'price_drop',
          params: { car: core.trimLabel(t), old_price: s.last_price, new_price: price, saving: round2(s.last_price - price), lock_days: settings.num('quotation_days') } });
        if (msg) { sent++; audit(null, 'price_drop_alert', 'trim', t.id, { user: s.user_id, old: s.last_price, new: price }); }
      }
      update.run(price, s.id); // remember rises too, so only a new drop below the latest price alerts again
    }
    return sent;
  };
  return r;
};
