const express = require("express");
const path = require("node:path");
const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "..", "client", "dist")));
app.use("/api/customers", require("./routes/customerRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use((req, res) => res.status(404).json({ error: "Маршрут не найден" }));
app.use(require("./middleware/errorHandler"));

module.exports = app;
