import { useState } from "react";
import Workspace from "./components/Workspace";

export default function App() {
  const [page, setPage] = useState("tables");
  const [menuOpen, setMenuOpen] = useState(false);

  function navigate(nextPage) {
    setPage(nextPage);
    setMenuOpen(false);
  }

  return (
    <div className="wrapper">
      {menuOpen && (
        <button
          className="menu-backdrop"
          aria-label="Закрыть меню"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        className={"sidebar " + (menuOpen ? "menu-open" : "")}
        data-color="white"
        data-active-color="info"
      >
        <div className="logo">
          <a
            href="#"
            className="simple-text logo-normal"
            onClick={(event) => {
              event.preventDefault();
              navigate("tables");
            }}
          >
            marketanalytics
          </a>
        </div>
        <nav className="sidebar-wrapper" aria-label="Главное меню">
          <ul className="nav">
            <li className={page === "tables" ? "active" : ""}>
              <a
                href="#tables"
                aria-current={page === "tables" ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate("tables");
                }}
              >
                <i className="nc-icon nc-tile-56" aria-hidden="true" />
                <p>Покупатели и заказы</p>
              </a>
            </li>
            <li className={page === "about" ? "active" : ""}>
              <a
                href="#about"
                aria-current={page === "about" ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate("about");
                }}
              >
                <i className="nc-icon nc-paper" aria-hidden="true" />
                <p>О приложении</p>
              </a>
            </li>
          </ul>
        </nav>
      </aside>

      <div className="main-panel">
        <header className="navbar navbar-expand-lg navbar-transparent">
          <div className="container-fluid">
            <button
              type="button"
              className="btn btn-link menu-toggle"
              aria-label="Открыть меню"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              ☰
            </button>
            <span className="navbar-brand">
              {page === "tables" ? "Покупатели и заказы" : "О приложении"}
            </span>
          </div>
        </header>

        <main className="content">
          {page === "tables" ? (
            <Workspace />
          ) : (
            <section className="card">
              <div className="card-header">
                <h1 className="card-title">О приложении</h1>
              </div>
              <div className="card-body">
                <p>Приложение для управления покупателями и их заказами.</p>
                <p>
                  Чтобы изменить или удалить заказ, отметьте его строку в нижней
                  таблице.
                </p>
                <p>
                  Количество заказов и сумма покупок рассчитываются
                  автоматически. Данные покупателя можно добавить или изменить в
                  верхней таблице.
                </p>
                <p>
                  Оформление:{" "}
                  <a
                    href="https://www.creative-tim.com/product/paper-dashboard-react"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Paper Dashboard React - Creative Tim
                  </a>
                  .
                </p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
