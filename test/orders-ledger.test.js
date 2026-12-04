const test = require('node:test');
const assert = require('node:assert/strict');

const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    nextSettlementId: 501,
    customers: [{
      id: 7,
      name: 'Test Customer',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200
    }],
    settlements: []
  };
}

test('orders.list sorts mixed DD/MM/YYYY dates newest first', function () {
  var result = orders.list(orderDb(), {});

  assert.deepStrictEqual(result.map(function (order) { return order.date; }), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021'
  ]);
});

test('orders.list applies YYYY-MM-DD from/to filters to DD/MM/YYYY data', function () {
  var result = orders.list(orderDb(), {
    from: '2022-01-01',
    to: '2022-02-28'
  });

  assert.deepStrictEqual(result.map(function (order) { return order.date; }), [
    '30/01/2022'
  ]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts hyphenated dates and preserves other strings', function () {
  assert.equal(dates.normalizeDateKey('15/03/2022'), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022/03/15'), '2022/03/15');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey(null), '');
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement with numeric 500 updates a ₹1,232.01 balance correctly', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements.length, 1);
});

test('ledger.recordSettlement converts a numeric string before updating totals', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('ledger.recordSettlement rejects zero, negative, and non-numeric amounts', function () {
  var zeroDb = customerDb();
  var zero = ledger.recordSettlement(zeroDb, 7, 0);
  assert.deepStrictEqual(zero, {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(zeroDb.settlements.length, 0);

  var negativeDb = customerDb();
  var negative = ledger.recordSettlement(negativeDb, 7, -1);
  assert.deepStrictEqual(negative, {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(negativeDb.settlements.length, 0);

  var nonNumericDb = customerDb();
  var nonNumeric = ledger.recordSettlement(nonNumericDb, 7, 'abc');
  assert.deepStrictEqual(nonNumeric, {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(nonNumericDb.customers[0].totalSettled, 1200);
  assert.equal(ledger.listCustomers(nonNumericDb)[0].balance, 1232.01);
  assert.equal(nonNumericDb.settlements.length, 0);
});

test('orders use real dates and settlements accept numeric strings but reject invalid amounts', function () {
  var result = orders.list(orderDb(), {
    from: '2022-01-01',
    to: '2022-02-28'
  });

  assert.deepStrictEqual(result.map(function (order) { return order.date; }), [
    '30/01/2022'
  ]);

  var db = customerDb();
  var settled = ledger.recordSettlement(db, 7, '500');
  assert.equal(settled.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);

  var invalid = ledger.recordSettlement(db, 7, 'abc');
  assert.equal(invalid.ok, false);
  assert.equal(db.customers[0].totalSettled, 1700);
});
