import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldResyncPush } from './push';

// Dec 15 2026: 0 push_subscriptions rows while devices still had permission and
// a live browser subscription; nothing re-saved them, so alerts reached nobody.
test('re-sync when permission is granted and a subscription exists', () => {
  assert.equal(shouldResyncPush({ permission: 'granted', hasSubscription: true, alreadySynced: false }), true);
});

test('never re-sync without permission, without a subscription, or twice a session', () => {
  assert.equal(shouldResyncPush({ permission: 'default', hasSubscription: true, alreadySynced: false }), false);
  assert.equal(shouldResyncPush({ permission: 'denied', hasSubscription: true, alreadySynced: false }), false);
  assert.equal(shouldResyncPush({ permission: 'unsupported', hasSubscription: true, alreadySynced: false }), false);
  assert.equal(shouldResyncPush({ permission: 'granted', hasSubscription: false, alreadySynced: false }), false);
  assert.equal(shouldResyncPush({ permission: 'granted', hasSubscription: true, alreadySynced: true }), false);
});
