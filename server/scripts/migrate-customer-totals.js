const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { db, pgp } = require("../config/db");

async function migrate() {
  const backup = await db.tx(async (transaction) => {
    const customers = await transaction.any(
      "SELECT * FROM customers ORDER BY customer_id",
    );
    const orders = await transaction.any(
      "SELECT * FROM orders ORDER BY order_id",
    );
    return { customers, orders };
  });
  const backupPath = path.join(
    os.tmpdir(),
    "shop-before-customer-totals-" + Date.now() + ".json",
  );
  await fs.writeFile(backupPath, JSON.stringify(backup, null, 2), {
    flag: "wx",
  });
  console.log("Резервная копия:", backupPath);

  const sql = await fs.readFile(
    path.join(__dirname, "../sql/migrate-customer-totals.sql"),
    "utf8",
  );
  await db.none(sql);
  console.log("Количество заказов и сумма покупок пересчитаны.");
}

migrate()
  .catch((error) => {
    console.error("Миграция не выполнена:", error.code || error.message);
    process.exitCode = 1;
  })
  .finally(() => pgp.end());
