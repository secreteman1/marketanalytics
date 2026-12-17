const { test } = require("node:test");
const assert = require("node:assert/strict");
const validate = require("../utils/validation");
const customer = {
  full_name: "Анна",
  registration_date: "2026-01-10",
};
const order = {
  customer_id: 1,
  product_name: "Мышь",
  total_amount: "1200.50",
  order_date: "2026-02-28",
  quantity: 1,
};
const invalid = (fn) => assert.throws(fn, (err) => err.status === 400);

test("ID: SQL-инъекция, дробь, ноль и переполнение отклоняются", () => {
  assert.equal(validate.id("12"), 12);
  for (const id of ["0", "-1", "1.2", "1 OR 1=1", "2147483648"]) {
    invalid(() => validate.id(id));
  }
});

test("Пагинация: значения по умолчанию и переход к следующей странице", () => {
  assert.deepEqual(validate.pagination({}), { limit: 20, offset: 0 });
  assert.deepEqual(validate.pagination({ limit: "2", offset: "2" }), {
    limit: 2,
    offset: 2,
  });
});

test("Пагинация: отрицательные, слишком большие и повторяющиеся параметры отклоняются", () => {
  for (const query of [
    { limit: "0" },
    { limit: "101" },
    { offset: "-1" },
    { offset: "2147483648" },
    { limit: ["1", "2"] },
    { page: "1" },
  ])
    invalid(() => validate.pagination(query));
});

test("Обязательные, неизвестные и недопустимые поля отклоняются", () => {
  invalid(() => validate.customer({}));
  invalid(() => validate.customer(null));
  invalid(() => validate.customer([]));
  invalid(() => validate.customer({ ...customer, customer_id: 1 }));
  invalid(() => validate.customer({ ...customer, full_name: "  " }));
  invalid(() => validate.customer({ ...customer, full_name: "а".repeat(101) }));
  invalid(() => validate.customer({ ...customer, order_count: 1 }));
  invalid(() => validate.customer({ ...customer, total_spent: "100.00" }));
});

test("NUMERIC: проверка точности, знака и границ", () => {
  assert.equal(validate.order(order).total_amount, "1200.50");
  for (const value of ["-1", "1.001", "NaN"]) {
    invalid(() => validate.order({ ...order, total_amount: value }));
  }
  assert.equal(
    validate.order({ ...order, total_amount: "9999999999.99" }).total_amount,
    "9999999999.99",
  );
  for (const value of ["10000000000", "1e3", Infinity, null]) {
    invalid(() => validate.order({ ...order, total_amount: value }));
  }
});

test("DATE: невозможные даты отклоняются, високосная дата допустима", () => {
  assert.equal(
    validate.order({ ...order, order_date: "2024-02-29" }).order_date,
    "2024-02-29",
  );
  for (const value of [
    "2026-02-29",
    "2026-04-31",
    "0000-01-01",
    "2026-13-01",
    "01.01.2026",
  ]) {
    invalid(() => validate.order({ ...order, order_date: value }));
  }
});

test("Заказ требует положительных customer_id и quantity", () => {
  invalid(() => validate.order({ ...order, customer_id: 0 }));
  invalid(() => validate.order({ ...order, quantity: 0 }));
});
