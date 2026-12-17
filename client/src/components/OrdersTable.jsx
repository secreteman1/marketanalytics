import { useEffect, useRef, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import { themeQuartz } from "ag-grid-community";
import { request, money, dateText } from "../api";
import OrderDialog from "./OrderDialog";
import DeleteDialog from "./DeleteDialog";

const pageSize = 10;
const selection = {
  mode: "singleRow",
  checkboxes: true,
  enableClickSelection: true,
  enableSelectionWithoutKeys: true,
};
const defaultColumn = {
  flex: 1,
  minWidth: 110,
  sortable: false,
  filter: false,
  resizable: true,
};
const columns = [
  { field: "order_id", headerName: "ID", maxWidth: 85 },
  { field: "product_name", headerName: "Товар", minWidth: 200, flex: 2 },
  { field: "customer_name", headerName: "Покупатель", minWidth: 190 },
  { field: "quantity", headerName: "Количество", maxWidth: 140 },
  {
    field: "total_amount",
    headerName: "Сумма",
    minWidth: 150,
    valueFormatter: ({ value }) => money(value),
  },
  {
    field: "order_date",
    headerName: "Дата",
    minWidth: 140,
    valueFormatter: ({ value }) => dateText(value),
  },
];

export default function OrdersTable({ customer, onChanged }) {
  const grid = useRef(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const customerId = customer?.customer_id;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ limit: pageSize, offset });
    if (customerId) query.set("customer_id", customerId);

    setLoading(true);
    setError("");
    setSelected(null);
    grid.current?.api?.deselectAll();

    request("/orders?" + query, { signal: controller.signal })
      .then((result) => {
        if (offset > 0 && result.data.length === 0) {
          setOffset(
            Math.max(
              0,
              Math.floor((result.pagination.total - 1) / pageSize) * pageSize,
            ),
          );
          return;
        }
        setRows(result.data);
        setTotal(result.pagination.total);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setRows([]);
          setError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [customerId, offset, version]);

  function reload() {
    setVersion((value) => value + 1);
  }

  function saved(order, editing) {
    setDialog(null);
    setMessage(
      editing
        ? "Заказ №" + order.order_id + " изменён."
        : "Заказ №" + order.order_id + " добавлен.",
    );
    reload();
    onChanged();
  }

  function deleted(order) {
    setDialog(null);
    setMessage("Заказ №" + order.order_id + " удалён.");
    reload();
    onChanged();
  }

  function openDialog(type) {
    setMessage("");
    setDialog({ type, order: type === "create" ? null : selected });
  }

  return (
    <section className="card" aria-labelledby="orders-title">
      <div className="card-header">
        <div className="table-heading">
          <div>
            <h2 className="card-title" id="orders-title">
              Заказы
            </h2>
            <p className="card-category">
              {customer
                ? "Покупатель: " + customer.full_name
                : "Все покупатели"}
            </p>
          </div>
          <div className="table-buttons" aria-label="Действия с заказами">
            <button
              type="button"
              className="btn btn-info btn-sm"
              onClick={() => openDialog("create")}
            >
              Добавить запись
            </button>
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              disabled={!selected || loading}
              onClick={() => openDialog("edit")}
            >
              Изменить
            </button>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              disabled={!selected || loading}
              onClick={() => openDialog("delete")}
            >
              Удалить
            </button>
          </div>
        </div>
        <p className="selection-hint">
          {selected
            ? "Выбран заказ №" + selected.order_id
            : "Отметьте заказ флажком или нажмите на строку для изменения и удаления."}
        </p>
      </div>
      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button type="button" className="btn btn-link" onClick={reload}>
            Повторить
          </button>
        </div>
      )}
      <div className="data-grid orders-grid">
        <AgGridReact
          ref={grid}
          theme={themeQuartz}
          rowData={rows}
          columnDefs={columns}
          defaultColDef={defaultColumn}
          rowSelection={selection}
          rowHeight={46}
          loading={loading}
          getRowId={({ data }) => String(data.order_id)}
          onSelectionChanged={({ api }) =>
            setSelected(api.getSelectedRows()[0] || null)
          }
          localeText={{
            noRowsToShow: "Заказов пока нет",
            loadingOoo: "Загрузка…",
          }}
        />
      </div>
      <div className="card-footer table-pagination">
        <span>
          {loading
            ? "Загрузка…"
            : error
              ? "Заказы не загружены"
              : total
                ? offset +
                  1 +
                  "-" +
                  Math.min(offset + pageSize, total) +
                  " из " +
                  total
                : "Нет записей"}
        </span>
        <div className="table-buttons">
          <button
            type="button"
            className="btn btn-outline-default btn-sm"
            disabled={loading || offset === 0}
            onClick={() => setOffset(offset - pageSize)}
          >
            Назад
          </button>
          <button
            type="button"
            className="btn btn-outline-default btn-sm"
            disabled={loading || Boolean(error) || offset + pageSize >= total}
            onClick={() => setOffset(offset + pageSize)}
          >
            Далее
          </button>
        </div>
      </div>

      {dialog?.type === "delete" ? (
        <DeleteDialog
          order={dialog.order}
          onClose={() => setDialog(null)}
          onDeleted={deleted}
        />
      ) : (
        dialog && (
          <OrderDialog
            order={dialog.order}
            customer={customer}
            onClose={() => setDialog(null)}
            onSaved={saved}
          />
        )
      )}
    </section>
  );
}
