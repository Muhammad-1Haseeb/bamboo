import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidStatusTransition, canRoleAdvanceStatus } from './statusRules';

test('isValidStatusTransition allows linear progression', () => {
  assert.equal(isValidStatusTransition('placed', 'accepted'), true);
  assert.equal(isValidStatusTransition('accepted', 'preparing'), true);
  assert.equal(isValidStatusTransition('preparing', 'ready'), true);
  assert.equal(isValidStatusTransition('ready', 'served'), true);
});

test('isValidStatusTransition forbids illegal skips or backwards movement', () => {
  // Cannot skip from placed directly to ready
  assert.equal(isValidStatusTransition('placed', 'ready'), false);
  // Cannot revert from ready back to preparing
  assert.equal(isValidStatusTransition('ready', 'preparing'), false);
  // Terminal state served cannot be changed
  assert.equal(isValidStatusTransition('served', 'preparing'), false);
});

test('canRoleAdvanceStatus enforces kitchen vs waiter vs admin permissions', () => {
  // Kitchen can move preparing -> ready
  assert.equal(canRoleAdvanceStatus('kitchen', 'preparing', 'ready'), true);
  // Kitchen CANNOT mark ready as served (only waiter or admin can)
  assert.equal(canRoleAdvanceStatus('kitchen', 'ready', 'served'), false);

  // Waiter can accept placed order
  assert.equal(canRoleAdvanceStatus('waiter', 'placed', 'accepted'), true);
  // Waiter can mark ready as served
  assert.equal(canRoleAdvanceStatus('waiter', 'ready', 'served'), true);

  // Admin has full authorization for any valid transition
  assert.equal(canRoleAdvanceStatus('admin', 'preparing', 'ready'), true);
  assert.equal(canRoleAdvanceStatus('admin', 'ready', 'served'), true);
});
