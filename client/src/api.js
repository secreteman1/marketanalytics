export async function request(path, options = {}) {
  let response;
  try {
    response = await fetch("/api" + path, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Не удалось связаться с сервером. Проверьте подключение и повторите попытку.",
    );
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.error || "Не удалось выполнить запрос. Попробуйте ещё раз.",
    );
  if (!data) throw new Error("Сервер вернул некорректный ответ.");
  return data;
}

export const money = (value) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export const dateText = (value) => {
  if (!value) return "-";
  // API возвращает DATE как YYYY-MM-DD без преобразования часового пояса.
  const [year, month, day] = value.slice(0, 10).split("-");
  return [day, month, year].join(".");
};

export const today = () => {
  const value = new Date();
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
};
