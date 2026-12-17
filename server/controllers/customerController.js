const model = require("../models/customerModel");
const validate = require("../utils/validation");
const HttpError = require("../utils/HttpError");

exports.options = async (req, res) => {
  const { limit, offset } = validate.pagination(req.query, ["search"]);
  const search = req.query.search ?? "";
  if (typeof search !== "string" || search.length > 100) {
    throw new HttpError(400, "Поиск: требуется строка длиной до 100 символов");
  }
  const data = await model.options(limit, offset, search.trim());
  res.json({ data, pagination: { limit, offset, count: data.length } });
};

exports.list = async (req, res) => {
  const { limit, offset } = validate.pagination(req.query);
  const data = await model.list(limit, offset);
  res.json({ data, pagination: { limit, offset, count: data.length } });
};

exports.getById = async (req, res) => {
  const customer = await model.findById(validate.id(req.params.id));
  if (!customer) throw new HttpError(404, "Покупатель не найден");
  res.json(customer);
};

exports.create = async (req, res) => {
  const customer = await model.create(validate.customer(req.body));
  res
    .location("/api/customers/" + customer.customer_id)
    .status(201)
    .json(customer);
};

exports.update = async (req, res) => {
  const id = validate.id(req.params.id);
  const customer = await model.update(id, validate.customer(req.body));
  if (!customer) throw new HttpError(404, "Покупатель не найден");
  res.json(customer);
};

exports.remove = async (req, res) => {
  const customer = await model.remove(validate.id(req.params.id));
  if (!customer) throw new HttpError(404, "Покупатель не найден");
  res.status(204).end();
};
