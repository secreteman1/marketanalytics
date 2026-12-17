module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || 500;
  let message = status < 500 ? err.message : "Внутренняя ошибка сервера";

  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Некорректный JSON";
  } else if (err.code === "23503") {
    status = 409;
    message =
      req.method === "DELETE"
        ? "Нельзя удалить покупателя: у него есть заказы"
        : "Указанный покупатель не существует";
  } else if (err.code === "23505") {
    status = 409;
    message = "Запись с таким ключом уже существует";
  } else if (
    ["23502", "23514", "22P02", "22003", "22007", "22008", "22001"].includes(
      err.code,
    )
  ) {
    status = 400;
    message = "Данные не соответствуют ограничениям базы";
  }
  if (status >= 500) console.error("Ошибка сервера:", err.code || err.name);
  res.status(status).json({ error: message });
};
