// Запускает интеграционные тесты с настройками из .env.
// Тесты создают и удаляют собственную схему, не меняя таблицы магазина.
const { spawnSync } = require("node:child_process");
const { db, pgp } = require("../config/db");
const config = db.$cn;
let url;
if (typeof config === "string") {
  url = new URL(config);
} else {
  url = new URL("postgres://localhost");
  url.hostname = config.host;
  url.port = config.port;
  url.username = config.user;
  url.password = config.password || "";
  url.pathname = "/" + config.database;
}
pgp.end();
const result = spawnSync(
  process.execPath,
  [
    "--test",
    "test/api.test.js",
    "test/validation.test.js",
    "test/datasource.test.js",
  ],
  {
    cwd: require("node:path").join(__dirname, ".."),
    env: { ...process.env, TEST_DATABASE_URL: url.toString() },
    stdio: "inherit",
  },
);
if (result.error)
  console.error("Не удалось запустить тесты:", result.error.code);
process.exitCode = result.status ?? 1;
