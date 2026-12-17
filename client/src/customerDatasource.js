// Каждый вызов getRows запрашивает только один блок с сервера.
// SQL LIMIT/OFFSET применяются в models/customerModel.js.
export function createCustomerDatasource({
  fetchPage,
  onError = () => {},
  onEmpty = () => {},
}) {
  const pending = new Set();
  let destroyed = false;
  return {
    async getRows(params) {
      const controller = new AbortController();
      pending.add(controller);
      const limit = params.endRow - params.startRow;
      try {
        const result = await fetchPage(
          limit,
          params.startRow,
          controller.signal,
        );
        if (destroyed) return;
        const lastRow =
          result.data.length < limit
            ? params.startRow + result.data.length
            : undefined;
        params.successCallback(result.data, lastRow);
        if (params.startRow === 0) onEmpty(result.data.length === 0);
        onError("");
      } catch (err) {
        if (!destroyed) {
          params.failCallback();
          if (err.name !== "AbortError") onError(err.message);
        }
      } finally {
        pending.delete(controller);
      }
    },
    destroy() {
      destroyed = true;
      for (const controller of pending) controller.abort();
      pending.clear();
    },
  };
}
