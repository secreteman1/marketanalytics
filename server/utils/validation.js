const HttpError = require("./HttpError");
const MAX_INTEGER = 2147483647;
const fail = (message) => {
  throw new HttpError(400, message);
};

function integer(value, name, min = 0, max = MAX_INTEGER) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    fail(`${name}: требуется целое число от ${min} до ${max}`);
  }
  return value;
}

function id(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    fail("id должен быть положительным целым числом");
  }
  return integer(Number(value), "id", 1);
}

function pagination(query, extraKeys = []) {
  const allowed = ["limit", "offset", ...extraKeys];
  if (Object.keys(query).some((key) => !allowed.includes(key))) {
    fail("Допустимые параметры запроса: " + allowed.join(", "));
  }
  function parse(value, name, fallback, min, max) {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
      fail(`${name}: требуется целое число`);
    }
    return integer(Number(value), name, min, max);
  }
  return {
    limit: parse(query.limit, "limit", 20, 1, 100),
    offset: parse(query.offset, "offset", 0, 0, MAX_INTEGER),
  };
}

function text(value, name, maxLength) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    Array.from(value.trim()).length > maxLength
  ) {
    fail(`${name}: требуется непустая строка длиной до ${maxLength} символов`);
  }
  return value.trim();
}

// NUMERIC принимается строкой или числом; в SQL передаётся строка,
// чтобы не вносить дополнительную погрешность при работе с деньгами.
function decimal(value, name, integerDigits, max) {
  if (typeof value !== "string" && typeof value !== "number") {
    fail(
      `${name}: требуется неотрицательное число с максимум двумя знаками после точки`,
    );
  }
  const normalized = String(value);
  const pattern = new RegExp(
    "^(0|[1-9]\\d{0," + (integerDigits - 1) + "})(\\.\\d{1,2})?$",
  );
  if (
    !pattern.test(normalized) ||
    (max !== undefined && Number(normalized) > max)
  ) {
    fail(`${name}: неверное значение или превышена допустимая точность`);
  }
  return normalized;
}

function date(value, name) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(`${name}: требуется дата YYYY-MM-DD`);
  }
  const parsed = new Date(value + "T00:00:00.000Z");
  if (
    value.startsWith("0000-") ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    fail(`${name}: несуществующая дата`);
  }
  return value;
}

function body(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail("Тело запроса должно быть JSON-объектом");
  }
  const keys = Object.keys(value);
  if (keys.some((key) => !fields.includes(key)))
    fail("Тело запроса содержит неизвестные поля");
  if (fields.some((key) => !Object.hasOwn(value, key))) {
    fail("Обязательные поля: " + fields.join(", "));
  }
}

function customer(value) {
  body(value, ["full_name", "registration_date"]);
  return {
    full_name: text(value.full_name, "full_name", 100),
    registration_date: date(value.registration_date, "registration_date"),
  };
}

function order(value) {
  body(value, [
    "customer_id",
    "product_name",
    "total_amount",
    "order_date",
    "quantity",
  ]);
  return {
    customer_id: integer(value.customer_id, "customer_id", 1),
    product_name: text(value.product_name, "product_name", 150),
    total_amount: decimal(value.total_amount, "total_amount", 10),
    order_date: date(value.order_date, "order_date"),
    quantity: integer(value.quantity, "quantity", 1),
  };
}

module.exports = { id, pagination, customer, order };
