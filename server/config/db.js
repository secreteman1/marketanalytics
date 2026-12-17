const path = require("node:path");
require("dotenv").config({
  path: path.join(__dirname, "..", "..", ".env"),
  quiet: true,
});
const pgp = require("pg-promise")();
// DATE не содержит времени: возвращаем исходную дату без сдвига часового пояса.
pgp.pg.types.setTypeParser(1082, (value) => value);
const db = pgp(
  process.env.DATABASE_URL || {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5433),
    database: process.env.PGDATABASE || "shop_db",
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD,
    connectionTimeoutMillis: 5000,
    max: 10,
  },
);
module.exports = { db, pgp };
