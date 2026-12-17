import { useState } from "react";
import { request } from "../api";
import Modal from "./Modal";

export default function DeleteDialog({ order, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");

    try {
      await request("/orders/" + order.order_id, { method: "DELETE" });
      onDeleted(order);
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Удалить заказ?" busy={busy} onClose={onClose}>
      <div className="modal-body">
        <p>
          Удалить заказ №{order.order_id} «{order.product_name}»?
        </p>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
      </div>
      <div className="modal-footer">
        <button
          type="button"
          className="btn btn-outline-default"
          disabled={busy}
          onClick={onClose}
        >
          Отмена
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={busy}
          onClick={remove}
        >
          {busy ? "Удаление…" : "Удалить заказ"}
        </button>
      </div>
    </Modal>
  );
}
