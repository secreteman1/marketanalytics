# marketanalytics

Приложение для работы с покупателями и заказами.
Клиент - React и AG Grid (`client/`), сервер - Node.js, Express и pg-promise (`server/`), база - PostgreSQL.

## Установка

Нужны Node.js 20+ и PostgreSQL. Команды выполняются из корня проекта.
В PowerShell при блокировке `npm.ps1` используйте `npm.cmd` вместо `npm`.

```sh
npm ci
npm --prefix server ci
npm --prefix client ci
```

Скопируйте `.env.example` в `.env` и укажите свои параметры PostgreSQL:
`PGUSER`, `PGPASSWORD` и `PGPORT`. Настроенный `.env` перезаписывать не нужно.

## База данных

```sh
psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -f init-db.sql
```

Замените порт и пользователя на свои. Если `psql` отсутствует в PATH, укажите путь к `psql.exe`.
Скрипт запускается один раз для создания новой базы `shop_db`.

## Запуск

```sh
npm run build
npm start
```

Приложение: http://127.0.0.1:3000 (порт задаётся через `PORT` в `.env`).

Для разработки с автоматическим обновлением: `npm run dev`.
Адрес клиента: http://127.0.0.1:5173.

## Проверки

```sh
npm test
npm run test:integration
```

Интеграционные тесты используют подключение из `.env` и отдельную временную схему.
Нужны права CREATE SCHEMA; рабочие таблицы не изменяются.

## Оформление

Использован [Paper Dashboard React от Creative Tim](https://www.creative-tim.com/product/paper-dashboard-react), лицензия MIT.
Стили, шрифты и лицензия находятся в `client/src/vendor/paper-dashboard/`.
