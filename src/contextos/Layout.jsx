import { useContext } from "react";
import { NavLink, Outlet } from "react-router";
import { CarrinhoContext } from "../contextos/CarrinhoContext.js";
import { TemaContext } from "../contextos/TemaContext.js";

export function Layout() {
  const { itens } = useContext(CarrinhoContext);
  const { tema, alternarTema } = useContext(TemaContext);

  const quantidadeLinhas = itens.length;

  return (
    <div className="casca" data-tema={tema}>
      <header className="cabecalho">
        <div className="cabecalho__conteudo">
          <NavLink to="/" className="marca">
            AgroFeira
          </NavLink>

          <nav className="navegacao" aria-label="Navegação principal">
            <NavLink to="/" end>
              Início
            </NavLink>
            <NavLink to="/catalogo">Catálogo</NavLink>
            <NavLink to="/pedidos">Meus pedidos</NavLink>
            <NavLink to="/carrinho">
              Carrinho ({quantidadeLinhas})
            </NavLink>
          </nav>

          <button
            type="button"
            className="botao-tema"
            onClick={alternarTema}
            aria-label={
              tema === "escuro"
                ? "Mudar para o tema claro"
                : "Mudar para o tema escuro"
            }
          >
            {tema === "escuro" ? "Tema claro" : "Tema escuro"}
          </button>
        </div>
      </header>

      <main className="conteudo-principal">
        <Outlet />
      </main>

      <footer className="rodape">
        <p>AgroFeira — Produtos frescos de Paragominas, PA.</p>
      </footer>
    </div>
  );
}