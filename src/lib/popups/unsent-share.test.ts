import test from 'node:test';
import assert from 'node:assert/strict';
import { unsentShareCopy } from './unsent-share';

const base = {
  id: 'i1',
  kind: 'invoice' as const,
  number: 'INV-0007',
  client: 'Brandon Lee',
  total: 200,
  dueDate: '2026-11-12',
  // 2:14 PM local, whatever the machine's zone: built from local parts.
  sharedAt: new Date(2026, 10, 8, 14, 14).toISOString(),
  offline: true,
};

test('S1 carries the number, the client, the figure and both truths', () => {
  const copy = unsentShareCopy(base);
  assert.equal(copy.title, 'Shared, but not marked sent');
  assert.match(copy.eyebrow, /^INV-0007 · Brandon Lee · \$200\.00$/);
  assert.equal(copy.truths[0].ok, true);
  assert.equal(copy.truths[0].title, 'Brandon has the PDF');
  assert.match(copy.truths[0].body, /^Shared 2:14 PM\. They can see \$200\.00 due Nov 12\.$/);
  assert.equal(copy.truths[1].ok, false);
  assert.equal(copy.truths[1].title, 'INV-0007 is still a draft in On It');
  assert.match(copy.truths[1].body, /No pay link/);
});

test('the cause line names offline or our end, never the other', () => {
  assert.equal(unsentShareCopy(base).sub, 'You went offline right after the share sheet closed.');
  assert.equal(
    unsentShareCopy({ ...base, offline: false }).sub,
    'Something broke on our end right after the share.',
  );
});

test('a second failure gets the "still offline" wording', () => {
  const copy = unsentShareCopy(base);
  assert.equal(copy.retryFailure.title, 'Still offline');
  assert.equal(
    copy.retryFailure.body,
    'INV-0007 stays a draft until you’re back. Brandon’s PDF is unaffected.',
  );
  assert.equal(
    unsentShareCopy({ ...base, client: null }).retryFailure.body,
    'INV-0007 stays a draft until you’re back. Your client’s PDF is unaffected.',
  );
});

test('a missing due date drops the clause instead of printing one', () => {
  const copy = unsentShareCopy({ ...base, dueDate: null });
  assert.equal(copy.truths[0].body.endsWith('They can see $200.00.'), true);
});

test('S1b and the done toast name the document', () => {
  const copy = unsentShareCopy(base);
  assert.equal(copy.cardTitle, 'INV-0007 is still a draft');
  assert.match(copy.cardText, /^Brandon has the PDF, but it isn’t marked sent/);
  assert.equal(copy.done, 'INV-0007 marked sent. Pay link is live.');
});

test('the invoice-detail variant renames the share action', () => {
  const copy = unsentShareCopy(base, { retryLabel: 'Share PDF again' });
  assert.match(copy.note, /Share PDF again opens the share sheet again/);
});

test('no client name falls back to neutral wording', () => {
  const copy = unsentShareCopy({ ...base, client: null });
  assert.equal(copy.truths[0].title, 'Your client has the PDF');
  assert.match(copy.eyebrow, /INV-0007 · Your client ·/);
});

// ── S1b, remembered: the storage rules ─────────────────────────────────────
import {
  forgetUnsentShare, readUnsentShare, rememberUnsentShare, restoreUnsentShare, unsentShareKey,
} from './unsent-share';

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  };
}

const row = {
  id: 'inv-1', status: 'draft', kind: 'invoice', invoice_number: 8,
  client_name: 'Brandon Test', total: '200.00', due_date: '2026-12-07',
};
const memory = { sharedAt: '2026-11-08T03:02:45.000Z', offline: true };

test('the key is per invoice, so two drafts cannot collide', () => {
  assert.equal(unsentShareKey('inv-1'), 'onit.unsentShare.inv-1');
});

test('write, read, clear', () => {
  const s = fakeStorage();
  rememberUnsentShare('inv-1', memory, s);
  assert.deepEqual(readUnsentShare('inv-1', s), memory);
  forgetUnsentShare('inv-1', s);
  assert.equal(readUnsentShare('inv-1', s), null);
  assert.equal(s.data.size, 0);
});

test('a stored record restores the card from the row', () => {
  const s = fakeStorage();
  rememberUnsentShare('inv-1', memory, s);
  const restored = restoreUnsentShare('inv-1', row, s);
  assert.equal(restored?.number, 'INV-0008');
  assert.equal(restored?.client, 'Brandon Test');
  assert.equal(restored?.total, 200);
  assert.equal(restored?.dueDate, '2026-12-07');
  assert.equal(restored?.sharedAt, memory.sharedAt);
  assert.equal(restored?.offline, true);
});

test('the draft gate: a row that left draft is cleared, not restored', () => {
  for (const status of ['sent', 'paid', 'void', null]) {
    const s = fakeStorage();
    rememberUnsentShare('inv-1', memory, s);
    assert.equal(restoreUnsentShare('inv-1', { ...row, status }, s), null);
    assert.equal(readUnsentShare('inv-1', s), null);
  }
});

test('a missing row clears the record', () => {
  const s = fakeStorage();
  rememberUnsentShare('inv-1', memory, s);
  assert.equal(restoreUnsentShare('inv-1', null, s), null);
  assert.equal(readUnsentShare('inv-1', s), null);
  rememberUnsentShare('inv-1', memory, s);
  assert.equal(restoreUnsentShare('inv-1', { ...row, id: 'inv-2' }, s), null);
  assert.equal(readUnsentShare('inv-1', s), null);
});

test('nothing stored means nothing restored, and no key invented', () => {
  const s = fakeStorage();
  assert.equal(restoreUnsentShare('inv-9', row, s), null);
  assert.equal(s.data.size, 0);
});

test('private mode (storage throws) is no memory, not an error', () => {
  const boom = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); },
  };
  assert.doesNotThrow(() => rememberUnsentShare('inv-1', memory, boom));
  assert.equal(readUnsentShare('inv-1', boom), null);
  assert.equal(restoreUnsentShare('inv-1', row, boom), null);
  assert.equal(restoreUnsentShare('inv-1', null, boom), null);
});

test('a corrupted record reads as no record', () => {
  const s = fakeStorage();
  s.setItem(unsentShareKey('inv-1'), '{not json');
  assert.equal(readUnsentShare('inv-1', s), null);
  s.setItem(unsentShareKey('inv-1'), JSON.stringify({ sharedAt: 5 }));
  assert.equal(readUnsentShare('inv-1', s), null);
});

// INV-0074 (Dec 15 2026): the row was SENT, yet the S1b card still said
// "still a draft" and Mark as sent failed with "That's gone". The card must
// retire the moment the row leaves draft, by any path.
import { unsentShareIsStale } from './unsent-share';

test('S1b is stale once the row leaves draft, or is gone', () => {
  assert.equal(unsentShareIsStale({ status: 'draft' }), false);
  for (const status of ['sent', 'paid', 'overdue', 'void', null]) {
    assert.equal(unsentShareIsStale({ status }), true, String(status));
  }
  assert.equal(unsentShareIsStale(null), true);
});
