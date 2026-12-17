const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");

// TEST_DATABASE_URL используется только при явном запуске интеграционных тестов.
// Для каждого запуска создаётся отдельная схема, public не изменяется.
test(
  "REST API: CRUD, LIMIT/OFFSET, валидация и внешние ключи",
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      "Укажите TEST_DATABASE_URL для интеграционного теста",
  },
  async (t) => {
    const url = new URL(process.env.TEST_DATABASE_URL);
    const schema = "api_test_" + process.pid + "_" + Date.now();
    const options = url.searchParams.get("options") || "";
    url.searchParams.set("options", options + " -csearch_path=" + schema);
    process.env.DATABASE_URL = url.toString();

    const { db, pgp } = require("../config/db");
    const app = require("../app");
    let server;
    t.after(async () => {
      try {
        if (server) await new Promise((resolve) => server.close(resolve));
        await db.none("DROP SCHEMA IF EXISTS $1:name CASCADE", [schema]);
      } finally {
        pgp.end();
      }
    });
    await db.none("CREATE SCHEMA $1:name", [schema]);
    const init = fs.readFileSync(
      path.join(__dirname, "..", "..", "init-db.sql"),
      "utf8",
    );
    await db.none(init.slice(init.indexOf("BEGIN;")));

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    async function request(method, route, body) {
      const response = await fetch(base + route, {
        method,
        headers:
          body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = response.status === 204 ? null : await response.json();
      return {
        status: response.status,
        data,
        location: response.headers.get("location"),
      };
    }
    const customer = {
      full_name: "Тест O'Brien",
      registration_date: "2026-12-14",
    };
    const created = await request("POST", "/api/customers", customer);
    assert.equal(created.status, 201);
    assert.equal(created.data.order_count, 0);
    assert.equal(Number(created.data.total_spent), 0);
    const cid = created.data.customer_id;
    assert.equal(created.location, "/api/customers/" + cid);
    assert.equal(
      (await request("GET", created.location)).data.full_name,
      customer.full_name,
    );

    const changed = await request("PUT", created.location, {
      ...customer,
      full_name: "Обновлён",
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.data.full_name, "Обновлён");

    const order = {
      customer_id: cid,
      product_name: "Тестовый заказ",
      total_amount: "123.45",
      order_date: "2026-12-14",
      quantity: 2,
    };
    const createdOrder = await request("POST", "/api/orders", order);
    assert.equal(createdOrder.status, 201);
    let totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 1);
    assert.equal(totals.total_spent, "246.90");
    assert.equal(
      (await request("GET", createdOrder.location)).data.total_amount,
      "123.45",
    );
    const updatedOrder = await request("PUT", createdOrder.location, {
      ...order,
      quantity: 3,
      total_amount: "200.00",
    });
    assert.equal(updatedOrder.status, 200);
    assert.equal(updatedOrder.data.quantity, 3);
    assert.equal(updatedOrder.data.order_date, "2026-12-14");
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.total_spent, "600.00");
    const filtered = await request(
      "GET",
      "/api/orders?customer_id=" + cid + "&limit=1&offset=0",
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.pagination.total, 1);
    assert.equal(filtered.data.data[0].customer_id, cid);
    assert.equal(filtered.data.data[0].customer_name, "Обновлён");
    assert.equal(
      (await request("GET", "/api/orders?customer_id=abc")).status,
      400,
    );
    assert.equal(
      (
        await request("PUT", created.location, {
          ...customer,
          order_count: 100,
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request("PUT", created.location, {
          ...customer,
          total_spent: "999",
        })
      ).status,
      400,
    );

    await request("PUT", createdOrder.location, {
      ...order,
      customer_id: 1,
      total_amount: "200.00",
    });
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 0);
    assert.equal(Number(totals.total_spent), 0);
    const firstCustomer = (await request("GET", "/api/customers/1")).data;
    assert.equal(firstCustomer.order_count, 3);
    assert.equal(firstCustomer.total_spent, "8700.00");
    await request("PUT", createdOrder.location, {
      ...order,
      total_amount: "200.00",
    });

    for (const route of ["/api/customers", "/api/orders"]) {
      const first = await request("GET", route + "?limit=1&offset=0");
      const second = await request("GET", route + "?limit=1&offset=1");
      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(first.data.data.length, 1);
      assert.equal(second.data.data.length, 1);
      assert.notDeepEqual(first.data.data, second.data.data);
      assert.equal((await request("GET", route + "?limit=101")).status, 400);
      assert.equal((await request("GET", route + "/2147483647")).status, 404);
      assert.equal(
        (
          await request(
            "PUT",
            route + "/2147483647",
            route.endsWith("orders") ? order : customer,
          )
        ).status,
        404,
      );
      assert.equal(
        (await request("DELETE", route + "/2147483647")).status,
        404,
      );
    }

    assert.equal(
      (
        await request("POST", "/api/orders", {
          ...order,
          customer_id: 2147483647,
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await request("PUT", createdOrder.location, {
          ...order,
          customer_id: 2147483647,
        })
      ).status,
      409,
    );
    assert.equal((await request("DELETE", created.location)).status, 409);
    assert.equal((await request("POST", "/api/customers", {})).status, 400);
    assert.equal(
      (
        await request("POST", "/api/orders", {
          ...order,
          order_date: "2026-02-30",
        })
      ).status,
      400,
    );
    assert.equal(
      (await request("GET", "/api/orders/1%20OR%201=1")).status,
      400,
    );

    const malformed = await fetch(base + "/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    await malformed.json();

    assert.equal((await request("DELETE", createdOrder.location)).status, 204);
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 0);
    assert.equal(Number(totals.total_spent), 0);

    const concurrentOrders = await Promise.all(
      ["10.00", "20.00"].map((amount) =>
        request("POST", "/api/orders", { ...order, total_amount: amount }),
      ),
    );
    assert.ok(concurrentOrders.every((result) => result.status === 201));
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 2);
    assert.equal(totals.total_spent, "60.00");
    await Promise.all(
      concurrentOrders.map((result) => request("DELETE", result.location)),
    );
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 0);
    assert.equal(Number(totals.total_spent), 0);
    const bulkOrder = await request("POST", "/api/orders", {
      ...order, total_amount: "1999.00", quantity: 100,
    });
    assert.equal(bulkOrder.status, 201);
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.order_count, 1);
    assert.equal(totals.total_spent, "199900.00");
    await request("PUT", bulkOrder.location, {
      ...order, total_amount: "1999.00", quantity: 1,
    });
    totals = (await request("GET", created.location)).data;
    assert.equal(totals.total_spent, "1999.00");
    assert.equal((await request("DELETE", bulkOrder.location)).status, 204);
    assert.equal((await request("DELETE", created.location)).status, 204);
    assert.equal((await request("GET", created.location)).status, 404);
    assert.equal((await request("GET", createdOrder.location)).status, 404);

    // Больше двух блоков: проверяем, что страницы не повторяются и не обрезаются.
    await db.none(`INSERT INTO customers
    (full_name, registration_date)
    SELECT 'Infinite customer ' || n, '2026-12-14'::date FROM generate_series(1, 42) n`);
    const blocks = await Promise.all(
      [0, 20, 40].map((offset) =>
        request("GET", "/api/customers?limit=20&offset=" + offset),
      ),
    );
    assert.deepEqual(
      blocks.map((block) => block.data.data.length),
      [20, 20, 5],
    );
    const ids = blocks.flatMap((block) =>
      block.data.data.map((row) => row.customer_id),
    );
    assert.equal(new Set(ids).size, 45);
    const customerOptions = await request(
      "GET",
      "/api/customers/options?search=Infinite%20customer%2042&limit=20&offset=0",
    );
    assert.equal(customerOptions.status, 200);
    assert.equal(customerOptions.data.data.length, 1);
    assert.equal(
      customerOptions.data.data[0].full_name,
      "Infinite customer 42",
    );
    assert.equal(
      (await request("GET", "/api/customers/options?search=%27%20OR%201%3D1"))
        .data.data.length,
      0,
    );
  },
);
