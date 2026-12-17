import { useState } from "react";
import CustomerTable from "./CustomerTable";
import OrdersTable from "./OrdersTable";

export default function Workspace() {
  const [customer, setCustomer] = useState(null);
  const [customerVersion, setCustomerVersion] = useState(0);

  return (
    <>
      <CustomerTable onSelect={setCustomer} refreshVersion={customerVersion} />
      <OrdersTable
        key={customer?.customer_id || "all"}
        customer={customer}
        onChanged={() => setCustomerVersion((version) => version + 1)}
      />
    </>
  );
}
