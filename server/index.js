const { db, pgp } = require("./config/db");
const app = require("./app");

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3000);

async function start() {
  await db.one("SELECT 1 AS connected");

  const server = app.listen(port, host);
  server.on("listening", () => {
    console.log(`Приложение запущено: http://${host}:${port}`);
  });
  server.on("error", (error) => {
    console.error("Ошибка HTTP-сервера:", error.code);
    pgp.end();
    process.exitCode = 1;
  });

  function stop() {
    server.close(() => pgp.end());
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

start().catch((error) => {
  console.error("Ошибка подключения к PostgreSQL:", error.code);
  pgp.end();
  process.exitCode = 1;
});
