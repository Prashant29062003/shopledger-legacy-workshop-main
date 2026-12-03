const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(id, name, sku, price, qty, hsn, gstRate) {
  return { id, name, sku, price, qty, hsn, gstRate };
}

function order(id, items, coupon) {
  return { id, items, coupon, total: 0 };
}

function figures(orderData) {
  const invoiceFigures = invoice.computeInvoiceFigures(orderData);
  const pricingFigures = pricing.computeTotals(orderData.items, orderData.coupon);
  return { invoiceFigures, pricingFigures };
}

test('CURRENT BEHAVIOUR: #1001 invoice uses supplied 5% and 12% gstRate values without a coupon', () => {
  const orderData = order(1001, [
    line(1, 'Indrayani Basmati Rice 5kg', 'GRN-001', 640, 1, '1006', 5),
    line(6, 'A2 Gir Cow Ghee 500ml', 'DRY-001', 450, 1, '0405', 12)
  ], '');
  const { invoiceFigures, pricingFigures } = figures(orderData);

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total
  }, { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176 });
  assert.deepStrictEqual({
    subtotal: pricingFigures.subtotal,
    discount: pricingFigures.discount,
    tax: pricingFigures.tax,
    total: pricingFigures.total
  }, { subtotal: 1090, discount: 0, tax: 86, total: 1176 });
  assert.deepStrictEqual(invoiceFigures.rows.map((row) => row.gstPercent), [5, 12]);
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 invoice discounts subtotal plus GST while pricing discounts subtotal before GST', () => {
  const orderData = order(1002, [
    line(1, 'Indrayani Basmati Rice 5kg', 'GRN-001', 640, 1, '1006', 5),
    line(6, 'A2 Gir Cow Ghee 500ml', 'DRY-001', 450, 1, '0405', 12)
  ], 'SAVE10');
  const { invoiceFigures, pricingFigures } = figures(orderData);

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    total: invoiceFigures.total
  }, { subtotal: 1090, discount: 117.6, tax: 86, total: 1058.4 });
  assert.deepStrictEqual({
    subtotal: pricingFigures.subtotal,
    discount: pricingFigures.discount,
    tax: pricingFigures.tax,
    total: pricingFigures.total
  }, { subtotal: 1090, discount: 109, tax: 77.4, total: 1058.4 });
  assert.notEqual(invoiceFigures.discount, pricingFigures.discount);
  assert.notEqual(invoiceFigures.tax, pricingFigures.tax);
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 invoice ignores the configured ₹150 cap on a ₹2240 subtotal', () => {
  const orderData = order(1004, [
    line(5, 'Cold-Pressed Groundnut Oil 5L', 'OIL-002', 1120, 2, '1508', 5)
  ], 'SAVE10');
  const { invoiceFigures, pricingFigures } = figures(orderData);

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    total: invoiceFigures.total
  }, { subtotal: 2240, discount: 235.2, tax: 112, total: 2116.8 });
  assert.deepStrictEqual({
    subtotal: pricingFigures.subtotal,
    discount: pricingFigures.discount,
    tax: pricingFigures.tax,
    total: pricingFigures.total
  }, { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 });
  assert.equal(pricingFigures.discount, 150);
  assert.notEqual(invoiceFigures.total, pricingFigures.total);
});

test('CURRENT BEHAVIOUR: #1008 all-18% items without a coupon produce matching invoice and pricing totals', () => {
  const orderData = order(1008, [
    line(8, 'Assam CTC Masala Chai 250g', 'BEV-001', 140, 2, '0902', 18),
    line(9, 'Coffee Blend', 'BEV-002', 220, 1, '0901', 18)
  ], '');
  const { invoiceFigures, pricingFigures } = figures(orderData);

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total
  }, { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 });
  assert.deepStrictEqual({
    subtotal: pricingFigures.subtotal,
    discount: pricingFigures.discount,
    tax: pricingFigures.tax,
    total: pricingFigures.total
  }, { subtotal: 500, discount: 0, tax: 90, total: 590 });
  assert.deepStrictEqual(invoiceFigures.rows.map((row) => row.gstPercent), [18, 18]);
});
