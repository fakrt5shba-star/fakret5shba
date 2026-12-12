// سجل اللي الشباب بيعملوه: كل واحد يكتب باسمه هو بس، مرة واحدة، وصاحب الشغل بس اللي يقرا
const test = require('node:test');
const assert = require('node:assert/strict');
const targaryen = require('targaryen');
const rules = require('../../database.rules.json');

const base = (extra) => targaryen.database(rules, Object.assign({ admins: { owner1: true }, team: { m1: { name: 'محمود', active: true }, m2: { name: 'سيد', active: false } } }, extra || {})).with({ debug: false });
const entry = (uid, more) => Object.assign({ uid, name: 'محمود', what: 'دخل الأبلكيشن', at: 1 }, more || {});

test('an active member writes an entry in their own name only', () => {
  const db = base().as({ uid: 'm1' });
  assert.equal(db.write('activity/a1', entry('m1')).allowed, true);
  assert.equal(db.write('activity/a1', entry('m2')).allowed, false);
});
test('closed members and strangers cannot write', () => {
  assert.equal(base().as({ uid: 'm2' }).write('activity/a1', entry('m2')).allowed, false);
  assert.equal(base().as({ uid: 'x9' }).write('activity/a1', entry('x9')).allowed, false);
  assert.equal(base().write('activity/a1', entry('m1')).allowed, false);
});
test('entries cannot be changed or deleted afterwards, and are size-limited', () => {
  const db = base({ activity: { a1: entry('m1') } }).as({ uid: 'm1' });
  assert.equal(db.write('activity/a1', entry('m1', { what: 'تعديل' })).allowed, false);
  assert.equal(db.write('activity/a1', null).allowed, false);
  assert.equal(base().as({ uid: 'm1' }).write('activity/a2', entry('m1', { what: 'x'.repeat(141) })).allowed, false);
});
test('only the owner reads the log', () => {
  const data = { activity: { a1: entry('m1') } };
  assert.equal(base(data).as({ uid: 'owner1' }).read('activity').allowed, true);
  assert.equal(base(data).as({ uid: 'm1' }).read('activity').allowed, false);
});
