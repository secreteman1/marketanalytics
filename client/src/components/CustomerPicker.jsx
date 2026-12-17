import { useEffect, useRef, useState } from "react";
import { request } from "../api";

const pageSize = 20;
const label = (customer) => `${customer.full_name} (ID ${customer.customer_id})`;

export default function CustomerPicker({ value, initialCustomer, onChange }) {
  const input = useRef(null);
  const list = useRef(null);
  const [selected, setSelected] = useState(initialCustomer || null);
  const [text, setText] = useState(initialCustomer ? label(initialCustomer) : "");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    input.current.setCustomValidity(value ? "" : "Выберите покупателя из списка.");
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const timeout = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ search, limit: pageSize, offset });
        const result = await request("/customers/options?" + query, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setRows((current) => offset === 0 ? result.data : [...current, ...result.data]);
        setHasMore(result.data.length === pageSize);
      } catch (error) {
        if (error.name !== "AbortError") setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, offset === 0 ? 200 : 0);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [open, search, offset]);

  useEffect(() => {
    if (open) {
      list.current?.querySelector('[data-active="true"]')?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [active, open]);

  function show() {
    setText("");
    setSearch("");
    setRows([]);
    setOffset(0);
    setActive(0);
    setHasMore(true);
    setLoading(true);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    if (selected) setText(label(selected));
  }

  function change(event) {
    const next = event.target.value;
    setText(next);
    setSearch(next);
    setOffset(0);
    setRows([]);
    setActive(0);
    setHasMore(true);
    setLoading(true);
    setSelected(null);
    onChange(null);
    setOpen(true);
  }

  function choose(customer) {
    setSelected(customer);
    setText(label(customer));
    setOpen(false);
    onChange(customer);
  }

  function loadMore() {
    if (!loading && !error && hasMore) {
      setLoading(true);
      setOffset(rows.length);
    }
  }

  function keyDown(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show();
        return;
      }
      const next = event.key === "ArrowDown" ? active + 1 : active - 1;
      setActive(Math.max(0, Math.min(next, rows.length - 1)));
      if (next >= rows.length - 1) loadMore();
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (rows[active]) choose(rows[active]);
    }
  }

  return (
    <div className="customer-combobox">
      <input
        ref={input}
        id="order-customer"
        className="form-control"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="customer-options"
        aria-activedescendant={open && rows[active] ? "customer-option-" + rows[active].customer_id : undefined}
        required={!value}
        maxLength={100}
        value={text}
        placeholder={selected ? label(selected) : "Выберите или найдите покупателя"}
        onFocus={show}
        onClick={() => { if (!open) show(); }}
        onBlur={close}
        onChange={change}
        onKeyDown={keyDown}
      />
      <span className="customer-combobox-arrow" aria-hidden="true">⌄</span>
      {open && (
        <div
          ref={list}
          id="customer-options"
          className="customer-options"
          role="listbox"
          aria-label="Покупатели"
          aria-busy={loading}
          onScroll={(event) => {
            const element = event.currentTarget;
            if (element.scrollTop + element.clientHeight >= element.scrollHeight - 20) {
              loadMore();
            }
          }}
        >
          {rows.map((customer, index) => (
            <button
              key={customer.customer_id}
              id={"customer-option-" + customer.customer_id}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={value === customer.customer_id}
              data-active={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(customer)}
            >
              {label(customer)}
            </button>
          ))}
          {(loading || error || rows.length === 0) && (
            <div className="customer-options-status" role={error ? "alert" : "status"}>
              {error || (loading ? "Загрузка…" : "Покупатели не найдены")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
