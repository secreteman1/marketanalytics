const model = require("../models/orderModel");
const validate = require("../utils/validation");
const HttpError = require("../utils/HttpError");

exports.list = async (req, res) => {
  const { limit, offset } = validate.pagination(req.query, ["customer_id"]);
  const customerId =
    req.query.customer_id === undefined
      ? null
      : validate.id(req.query.customer_id);
  const [data, total] = await Promise.all([
    model.list(limit, offset, customerId),
    model.count(customerId),
  ]);
  res.json({ data, pagination: { limit, offset, count: data.length, total } });
};

exports.getById = async (req, res) => {
  const order = await model.findById(validate.id(req.params.id));
  if (!order) throw new HttpError(404, "Заказ не найден");
  res.json(order);
};

exports.create = async (req, res) => {
  const order = await model.create(validate.order(req.body));
  res
    .location("/api/orders/" + order.order_id)
    .status(201)
    .json(order);
};

exports.update = async (req, res) => {
  const id = validate.id(req.params.id);
  const order = await model.update(id, validate.order(req.body));
  if (!order) throw new HttpError(404, "Заказ не найден");
  res.json(order);
};

exports.remove = async (req, res) => {
  const order = await model.remove(validate.id(req.params.id));
  if (!order) throw new HttpError(404, "Заказ не найден");
  res.status(204).end();
};
