import { createRoot } from "react-dom/client";
import {
  ModuleRegistry,
  ClientSideRowModelModule,
  InfiniteRowModelModule,
  RowSelectionModule,
  LocaleModule,
  ValidationModule,
} from "ag-grid-community";
import App from "./App";
import "./vendor/paper-dashboard/css/bootstrap.min.css";
import "./vendor/paper-dashboard/css/paper-dashboard.min.css";
import "./styles.css";

ModuleRegistry.registerModules([
  ClientSideRowModelModule,
  InfiniteRowModelModule,
  RowSelectionModule,
  LocaleModule,
]);
if (import.meta.env.DEV) ModuleRegistry.registerModules([ValidationModule]);
createRoot(document.getElementById("root")).render(<App />);
