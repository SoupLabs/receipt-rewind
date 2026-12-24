const assert = require('node:assert/strict');
const { test } = require('node:test');
const core = require('../core.js');

const purchase = (changes = {}) => ({
  id: 'a', item: 'Headphones', store: 'Best Buy', priceCents: 10000, currentCents: null, savedCents: 0,
  purchaseDate: '2026-03-01', returnDays: 30, receipt: null, receiptText: '', ...changes,
});

test('counts days across leap years and clock changes', () => {
  assert.equal(core.daysLeft(purchase({ purchaseDate: '2028-02-28', returnDays: 2 }), '2028-02-28'), 2);
  assert.equal(core.dateLabel(core.deadline(purchase({ purchaseDate: '2028-02-28', returnDays: 2 }))), 'Mar 1, 2028');
  assert.equal(core.daysLeft(purchase(), '2026-03-31'), 0);
});

test('rejects dates that do not exist', () => {
  assert.ok(Number.isNaN(core.dateValue('2026-02-30')));
  assert.ok(Number.isNaN(core.dateValue('03/01/2026')));
});

test('warns from 7 days left until the deadline day', () => {
  assert.deepEqual([-1, 0, 7, 8].map(core.status), ['expired', 'expiring-soon', 'expiring-soon', 'active']);
});

test('reads prices as exact cents', () => {
  assert.equal(core.cents('19.99'), 1999);
  assert.equal(core.cents(' 0.1 '), 10);
  for (const bad of ['', '-5', '1.999', 'abc', '1000000.01']) assert.throws(() => core.cents(bad));
});

test('never counts the same saving twice', () => {
  assert.equal(core.potential(purchase()), 0);
  assert.equal(core.potential(purchase({ currentCents: 7000, savedCents: 2000 })), 1000);
  assert.equal(core.potential(purchase({ currentCents: 12000 })), 0);
});

test('adds up the dashboard', () => {
  const items = [purchase({ savedCents: 1000, currentCents: 8000 }), purchase({ id: 'b', priceCents: 500, returnDays: 1 })];
  assert.deepEqual(core.totals(items, '2026-03-25'), { spent: 10500, saved: 1000, potential: 1000, net: 9500, active: 1, soon: 1 });
});

test('sorts by deadline, then searches and filters', () => {
  const items = [purchase(), purchase({ id: 'b', item: 'Shoes', store: 'Nike', returnDays: 5 })];
  const ids = (query, filter) => core.visible(items, query, filter, '2026-03-10').map((p) => p.id);
  assert.deepEqual(ids('', 'all'), ['b', 'a']);
  assert.deepEqual(ids('nike', 'all'), ['b']);
  assert.deepEqual(ids('', 'active'), ['a']);
  assert.deepEqual(ids('', 'expired'), ['b']);
});

test('refuses damaged saved data', () => {
  assert.deepEqual(core.decode(null), []);
  assert.equal(core.decode(JSON.stringify([purchase()])).length, 1);
  for (const bad of ['{}', 'oops', JSON.stringify([purchase({ returnDays: -1 })]), JSON.stringify([purchase(), purchase()])]) {
    assert.throws(() => core.decode(bad));
  }
});
