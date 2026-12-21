import { useContext } from "react";
import { NavLink, Outlet } from "react-router";
import { CarrinhoContext } from "../contextos/CarrinhoContext.js";
import { TemaContext } from "../contextos/TemaContext.js";

export function Layout() {
  const { itens } = useContext(CarrinhoContext);
  const { tema, alternarTema } = useContext(TemaContext);

  return (
    <div className="casca" data-tema={tema}>
      <header className="cabecalho">
        <nav aria-label="Navegação principal">
          <NavLink to="/" end>Início</NavLink>
          <NavLink to="/catalogo">Catálogo</NavLink>
          <NavLink to="/pedidos">Meus pedidos</NavLink>
          <NavLink to="/carrinho">Carrinho ({itens.length})</NavLink>
        </nav>
        <button
          type="button"
          onClick={alternarTema}
          aria-pressed={tema === "escuro"}
        >
          {tema === "escuro" ? "Tema claro" : "Tema escuro"}
        </button>
      </header>

      <main className="conteudo">
        <Outlet />
      </main>

      <footer className="rodape">
        <p>AgroFeira — Paragominas, PA</p>
      </footer>
    </div>
  );
}