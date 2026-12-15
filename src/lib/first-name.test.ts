import test from 'node:test';
import assert from 'node:assert/strict';
import { clientFirstName } from './first-name';

// INV-0074 (Dec 15 2026): "Mr Derick" rendered as "Mr has the PDF" / "Sent to Mr".
test('a title keeps the name after it', () => {
  assert.equal(clientFirstName('Mr Derick'), 'Mr Derick');
  assert.equal(clientFirstName('Mrs. Ana Lopez'), 'Mrs. Ana');
  assert.equal(clientFirstName('dr smith'), 'dr smith');
  assert.equal(clientFirstName('Mr'), 'Mr');
});

test('a plain name gives the first word; empty gives null', () => {
  assert.equal(clientFirstName('Brandon Lee'), 'Brandon');
  assert.equal(clientFirstName('  Mrinal  Shah '), 'Mrinal');
  assert.equal(clientFirstName(''), null);
  assert.equal(clientFirstName(null), null);
});
