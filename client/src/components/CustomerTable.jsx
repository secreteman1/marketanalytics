import { useEffect, useMemo, useRef, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import { themeQuartz } from "ag-grid-community";
import { createCustomerDatasource } from "../customerDatasource";
import { request, dateText, money } from "../api";
import CustomerDialog from "./CustomerDialog";

const columns = [
  { field: "customer_id", headerName: "ID", maxWidth: 90 },
  { field: "full_name", headerName: "Покупатель", minWidth: 210, flex: 2 },
  {
    field: "registration_date",
    headerName: "Регистрация",
    minWidth: 150,
    valueFormatter: ({ value }) => dateText(value),
  },
  { field: "order_count", headerName: "Заказов", minWidth: 110 },
  {
    field: "total_spent",
    headerName: "Сумма покупок",
    minWidth: 170,
    valueFormatter: ({ value }) => (value == null ? "" : money(value)),
  },
];
const defaultColumn = {
  flex: 1,
  minWidth: 110,
  sortable: false,
  filter: false,
  resizable: true,
};
const selection = {
  mode: "singleRow",
  checkboxes: true,
  enableClickSelection: true,
  enableSelectionWithoutKeys: true,
};

export default function CustomerTable({ onSelect, refreshVersion }) {
  const grid = useRef(null);
  const [selected, setSelected] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [error, setError] = useState("");
  const [empty, setEmpty] = useState(false);
  const [message, setMessage] = useState("");

  const datasource = useMemo(
    () =>
      createCustomerDatasource({
        fetchPage: (limit, offset, signal) =>
          request("/customers?limit=" + limit + "&offset=" + offset, {
            signal,
          }),
        onError: setError,
        onEmpty: setEmpty,
      }),
    []
  );

  useEffect(() => {
    grid.current?.api?.refreshInfiniteCache();
  }, [refreshVersion]);

  function saved(customer, editing) {
    setDialog(null);
    setMessage(
      editing
        ? "Данные покупателя сохранены."
        : "Покупатель №" + customer.customer_id + " добавлен."
    );
    grid.current.api.deselectAll();
    setSelected(null);
    onSelect(null);
    grid.current.api.refreshInfiniteCache();
  }

  return (
    <section className="card" aria-labelledby="customers-title">
      <div className="card-header table-heading">
        <div>
          <h1 className="card-title" id="customers-title">
            Покупатели
          </h1>
          <p className="card-category">
            Отметьте покупателя для просмотра его заказов. Снимите отметку,
            чтобы показать все.
          </p>
        </div>
        <div className="table-buttons">
          <button
            type="button"
            className="btn btn-info btn-sm"
            onClick={() => {
              setMessage("");
              setDialog({ customer: null });
            }}
          >
            Добавить покупателя
          </button>
          <button
            type="button"
            className="btn btn-outline-info btn-sm"
            disabled={!selected}
            onClick={() => {
              setMessage("");
              setDialog({ customer: selected });
            }}
          >
            Изменить покупателя
          </button>
        </div>
      </div>
      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button
            type="button"
            className="btn btn-link"
            onClick={() => grid.current.api.refreshInfiniteCache()}
          >
            Повторить
          </button>
        </div>
      )}
      {empty && !error && <p className="table-note">Покупателей пока нет.</p>}
      <div className="data-grid customers-grid">
        <AgGridReact
          ref={grid}
          theme={themeQuartz}
          columnDefs={columns}
          defaultColDef={defaultColumn}
          rowModelType="infinite"
          datasource={datasource}
          cacheBlockSize={20}
          maxBlocksInCache={3}
          maxConcurrentDatasourceRequests={1}
          rowSelection={selection}
          rowHeight={46}
          getRowId={({ data }) => String(data.customer_id)}
          onSelectionChanged={({ api }) => {
            const customer = api.getSelectedRows()[0] || null;
            setSelected(customer);
            onSelect(customer);
          }}
        />
      </div>
      {dialog && (
        <CustomerDialog
          customer={dialog.customer}
          onClose={() => setDialog(null)}
          onSaved={saved}
        />
      )}
    </section>
  );
}
