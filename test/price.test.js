const test = require("node:test"),
  assert = require("node:assert");
const { calcPrice } = require("../price");
test("обычный заказ", () => assert.strictEqual(calcPrice(2, 15), 55));
test("срочный заказ", () => assert.strictEqual(calcPrice(2, 10, true), 75));
test("отрицательные часы", () => assert.throws(() => calcPrice(-1, 0)));
