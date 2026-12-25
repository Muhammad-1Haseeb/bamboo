export interface ItemPriceInput {
  basePrice: number;
  quantity: number;
  optionsPriceDelta?: number;
}

export interface PricingSummary {
  subtotal: number;
  taxAmount: number;
  serviceChargeAmount: number;
  total: number;
}

/**
 * Rounds a number to two decimal places
 */
export function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates item total given base price, options delta, and quantity
 */
export function calculateItemTotal(
  basePrice: number,
  quantity: number,
  optionsPriceDelta: number = 0
): number {
  const safeQty = Math.max(1, Math.floor(quantity));
  const unitPrice = Math.max(0, basePrice + optionsPriceDelta);
  return round2(unitPrice * safeQty);
}

/**
 * Calculates order subtotal, sales tax, service charge, and grand total
 */
export function calculateOrderPricing(
  items: ItemPriceInput[],
  taxRate: number = 0.0,
  serviceChargeRate: number = 0.0
): PricingSummary {
  const subtotal = items.reduce((acc, item) => {
    return acc + calculateItemTotal(item.basePrice, item.quantity, item.optionsPriceDelta);
  }, 0);

  const roundedSubtotal = round2(subtotal);
  const taxAmount = round2(roundedSubtotal * (taxRate / 100));
  const serviceChargeAmount = round2(roundedSubtotal * (serviceChargeRate / 100));
  const total = round2(roundedSubtotal + taxAmount + serviceChargeAmount);

  return {
    subtotal: roundedSubtotal,
    taxAmount,
    serviceChargeAmount,
    total,
  };
}

/**
 * Formats Pakistani Rupee currency
 */
export function formatPKR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return 'Rs. 0';
  }
  return `Rs. ${amount.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
