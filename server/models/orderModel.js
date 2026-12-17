const { db } = require("../config/db");

module.exports = {
  list(limit, offset, customerId = null) {
    return db.any(
      `SELECT o.*, c.full_name AS customer_name
       FROM orders o JOIN customers c ON c.customer_id = o.customer_id
       WHERE ($3::integer IS NULL OR o.customer_id = $3)
       ORDER BY o.order_id LIMIT $1 OFFSET $2`,
      [limit, offset, customerId],
    );
  },
  async count(customerId = null) {
    const row = await db.one(
      "SELECT COUNT(*)::integer AS total FROM orders WHERE ($1::integer IS NULL OR customer_id = $1)",
      [customerId],
    );
    return row.total;
  },
  findById(id) {
    return db.oneOrNone("SELECT * FROM orders WHERE order_id = $1", [id]);
  },
  create(data) {
    return db.one(
      `INSERT INTO orders (customer_id, product_name, total_amount, order_date, quantity)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        data.customer_id,
        data.product_name,
        data.total_amount,
        data.order_date,
        data.quantity,
      ],
    );
  },
  update(id, data) {
    return db.oneOrNone(
      `UPDATE orders SET customer_id = $2, product_name = $3,
        total_amount = $4, order_date = $5, quantity = $6
       WHERE order_id = $1 RETURNING *`,
      [
        id,
        data.customer_id,
        data.product_name,
        data.total_amount,
        data.order_date,
        data.quantity,
      ],
    );
  },
  remove(id) {
    return db.oneOrNone(
      "DELETE FROM orders WHERE order_id = $1 RETURNING order_id",
      [id],
    );
  },
};
