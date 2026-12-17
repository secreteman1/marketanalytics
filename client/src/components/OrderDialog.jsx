import { useState } from "react";
import { request, today } from "../api";
import Modal from "./Modal";
import CustomerPicker from "./CustomerPicker";

export default function OrderDialog({ order, customer, onClose, onSaved }) {
  const editing = Boolean(order);
  const initialCustomer = order
    ? { customer_id: order.customer_id, full_name: order.customer_name }
    : customer;
  const [form, setForm] = useState({
    customer_id: initialCustomer?.customer_id || "",
    product_name: order?.product_name || "",
    total_amount: order?.total_amount || "",
    quantity: order?.quantity || 1,
    order_date: order?.order_date || today(),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");
    try {
      const result = await request(
        editing ? "/orders/" + order.order_id : "/orders",
        {
          method: editing ? "PUT" : "POST",
          body: {
            ...form,
            customer_id: Number(form.customer_id),
            quantity: Number(form.quantity),
          },
        },
      );
      onSaved(result, editing);
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? "Изменить заказ №" + order.order_id : "Добавить заказ"}
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={save}>
        <fieldset className="modal-body" disabled={busy}>
          <div className="form-group">
            <label htmlFor="order-customer">Покупатель</label>
            <CustomerPicker
              value={form.customer_id}
              initialCustomer={initialCustomer}
              onChange={(row) =>
                setForm((current) => ({ ...current, customer_id: row?.customer_id ?? "" }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="product-name">Товар</label>
            <input
              id="product-name"
              name="product_name"
              className="form-control"
              required
              maxLength={150}
              value={form.product_name}
              onChange={change}
            />
          </div>
          <div className="row">
            <div className="col-sm-6 form-group">
              <label htmlFor="order-amount">Сумма заказа, ₽</label>
              <input
                id="order-amount"
                name="total_amount"
                className="form-control"
                type="number"
                required
                min="0"
                max="9999999999.99"
                step="0.01"
                value={form.total_amount}
                onChange={change}
              />
            </div>
            <div className="col-sm-6 form-group">
              <label htmlFor="order-quantity">Количество</label>
              <input
                id="order-quantity"
                name="quantity"
                className="form-control"
                type="number"
                required
                min="1"
                max="2147483647"
                step="1"
                value={form.quantity}
                onChange={change}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="order-date">Дата заказа</label>
            <input
              id="order-date"
              name="order_date"
              className="form-control"
              type="date"
              required
              min="0001-01-01"
              max="9999-12-31"
              value={form.order_date}
              onChange={change}
            />
          </div>
        </fieldset>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-outline-default"
            disabled={busy}
            onClick={onClose}
          >
            Отмена
          </button>
          <button type="submit" className="btn btn-info" disabled={busy}>
            {busy ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
