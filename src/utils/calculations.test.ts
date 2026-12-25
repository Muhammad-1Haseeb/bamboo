import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateItemTotal, calculateOrderPricing, formatPKR } from './calculations';

test('calculateItemTotal calculates base price with options and quantity', () => {
  // Base 1650 PKR, option delta 250 PKR, qty 2
  const total = calculateItemTotal(1650, 2, 250);
  assert.equal(total, 3800);
});

test('calculateItemTotal handles zero or negative quantities safely', () => {
  const total = calculateItemTotal(100, 0, 0);
  assert.equal(total, 100); // minimum 1
});

test('calculateOrderPricing computes subtotal with zero tax and service charge by default', () => {
  const items = [
    { basePrice: 1650, quantity: 1, optionsPriceDelta: 0 }, // 1650
    { basePrice: 160, quantity: 4, optionsPriceDelta: 0 },  // 640
  ];
  // Subtotal = 2290
  // Tax (0%) = 0
  // Service (0%) = 0
  // Total = 2290
  const result = calculateOrderPricing(items);

  assert.equal(result.subtotal, 2290);
  assert.equal(result.taxAmount, 0);
  assert.equal(result.serviceChargeAmount, 0);
  assert.equal(result.total, 2290);
});

test('formatPKR formats amounts nicely', () => {
  assert.equal(formatPKR(2770), 'Rs. 2,770');
  assert.equal(formatPKR(0), 'Rs. 0');
});
