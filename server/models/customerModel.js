const { db } = require("../config/db");

module.exports = {
  options(limit, offset, search) {
    return db.any(
      `SELECT customer_id, full_name FROM customers
       WHERE STRPOS(LOWER(full_name), LOWER($3)) > 0
         OR customer_id::text = $3
       ORDER BY customer_id LIMIT $1 OFFSET $2`,
      [limit, offset, search],
    );
  },
  list(limit, offset) {
    return db.any(
      "SELECT * FROM customers ORDER BY customer_id LIMIT $1 OFFSET $2",
      [limit, offset],
    );
  },
  findById(id) {
    return db.oneOrNone("SELECT * FROM customers WHERE customer_id = $1", [id]);
  },
  create(data) {
    return db.one(
      `INSERT INTO customers
        (full_name, registration_date)
       VALUES ($1, $2) RETURNING *`,
      [data.full_name, data.registration_date],
    );
  },
  update(id, data) {
    return db.oneOrNone(
      `UPDATE customers SET full_name = $2, registration_date = $3
       WHERE customer_id = $1 RETURNING *`,
      [id, data.full_name, data.registration_date],
    );
  },
  remove(id) {
    return db.oneOrNone(
      "DELETE FROM customers WHERE customer_id = $1 RETURNING customer_id",
      [id],
    );
  },
};
