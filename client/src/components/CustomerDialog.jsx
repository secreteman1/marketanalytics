import { useState } from "react";
import { request, today } from "../api";
import Modal from "./Modal";

export default function CustomerDialog({ customer, onClose, onSaved }) {
  const [form, setForm] = useState({
    full_name: customer?.full_name || "",
    registration_date: customer?.registration_date || today(),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");

    try {
      const result = await request(
        customer ? "/customers/" + customer.customer_id : "/customers",
        {
          method: customer ? "PUT" : "POST",
          body: form,
        },
      );
      onSaved(result, Boolean(customer));
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={customer ? "Изменить покупателя" : "Добавить покупателя"}
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={save}>
        <fieldset className="modal-body" disabled={busy}>
          <div className="form-group">
            <label htmlFor="customer-name">Имя покупателя</label>
            <input
              id="customer-name"
              className="form-control"
              required
              maxLength={100}
              value={form.full_name}
              onChange={(event) =>
                setForm({ ...form, full_name: event.target.value })
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="customer-registration">Дата регистрации</label>
            <input
              id="customer-registration"
              className="form-control"
              type="date"
              required
              min="0001-01-01"
              max="9999-12-31"
              value={form.registration_date}
              onChange={(event) =>
                setForm({ ...form, registration_date: event.target.value })
              }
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
