const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const source = pathToFileURL(
  path.join(__dirname, "../../client/src/customerDatasource.js"),
).href;

test("Infinite datasource запрашивает ровно нужный LIMIT/OFFSET и не объявляет конец полного блока", async () => {
  const { createCustomerDatasource } = await import(source);
  let success = false;
  const datasource = createCustomerDatasource({
    fetchPage: async (limit, offset) => {
      assert.equal(limit, 20);
      assert.equal(offset, 20);
      return {
        data: Array.from({ length: 20 }, (_, i) => ({ customer_id: i + 21 })),
      };
    },
  });
  await datasource.getRows({
    startRow: 20,
    endRow: 40,
    successCallback(rows, lastRow) {
      assert.equal(rows.length, 20);
      assert.equal(lastRow, undefined);
      success = true;
    },
    failCallback() {
      assert.fail("Unexpected failure");
    },
  });
  assert.ok(success);
});

test("Infinite datasource правильно завершает короткий и пустой блок", async () => {
  const { createCustomerDatasource } = await import(source);
  for (const count of [5, 0]) {
    let success = false;
    const datasource = createCustomerDatasource({
      fetchPage: async () => ({
        data: Array.from({ length: count }, () => ({})),
      }),
    });
    await datasource.getRows({
      startRow: 40,
      endRow: 60,
      successCallback(rows, lastRow) {
        assert.equal(lastRow, 40 + count);
        success = true;
      },
      failCallback() {
        assert.fail("Unexpected failure");
      },
    });
    assert.ok(success);
  }
});

test("Ошибка API вызывает failCallback без successCallback", async () => {
  const { createCustomerDatasource } = await import(source);
  let failures = 0;
  const datasource = createCustomerDatasource({
    fetchPage: async () => {
      throw new Error("Offline");
    },
    onError(message) {
      assert.equal(message, "Offline");
    },
  });
  await datasource.getRows({
    startRow: 0,
    endRow: 20,
    successCallback() {
      assert.fail("Unexpected success");
    },
    failCallback() {
      failures++;
    },
  });
  assert.equal(failures, 1);
});

test("При уничтожении таблицы незавершённые запросы отменяются", async () => {
  const { createCustomerDatasource } = await import(source);
  let signal;
  let finish;
  const datasource = createCustomerDatasource({
    fetchPage: (limit, offset, currentSignal) => {
      signal = currentSignal;
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  });
  const pending = datasource.getRows({
    startRow: 0,
    endRow: 20,
    successCallback() {
      assert.fail("Destroyed grid must not update");
    },
    failCallback() {
      assert.fail("Destroyed grid must not update");
    },
  });
  datasource.destroy();
  assert.equal(signal.aborted, true);
  finish({ data: [] });
  await pending;
});
