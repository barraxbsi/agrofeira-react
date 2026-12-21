import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useApi } from "../hooks/useApi.js";

const API_BASE = "https://fab-araujo.github.io/2026.2-LPS-BSI-PGM/api";

function estaNaSafra(safra, mesAtual) {
  if (!safra) return false;
  const { inicio, fim } = safra;
  if (inicio <= fim) {
    return mesAtual >= inicio && mesAtual <= fim;
  }
  return mesAtual >= inicio || mesAtual <= fim;
}

function formatarReais(centavos) {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function Catalogo() {
  const {
    dados: produtos,
    carregando,
    erro,
    recarregar,
  } = useApi(`${API_BASE}/produtos.json`);

  const { dados: categorias } = useApi(`${API_BASE}/categorias.json`);

  const [busca, setBusca] = useState("");
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("todas");
  const [apenasNaSafra, setApenasNaSafra] = useState(false);

  const inputBuscaRef = useRef(null);

  // Sincroniza o foco inicial com o campo de busca ao abrir o catálogo
  useEffect(() => {
    inputBuscaRef.current?.focus();
  }, []);

  // Sincroniza o atalho de teclado "/" com o foco no campo de busca
  useEffect(() => {
    function aoPressionarTecla(e) {
      if (
        e.key === "/" &&
        document.activeElement !== inputBuscaRef.current &&
        e.target.tagName !== "INPUT" &&
        e.target.tagName !== "TEXTAREA" &&
        e.target.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputBuscaRef.current?.focus();
      }
    }

    window.addEventListener("keydown", aoPressionarTecla);
    return () => window.removeEventListener("keydown", aoPressionarTecla);
  }, []);

  const mesAtual = new Date().getMonth() + 1;
  const termo = busca.trim().toLowerCase();

  const listaFiltrada = (produtos ?? []).filter((produto) => {
    const combinaBusca =
      termo === "" ||
      produto.nome.toLowerCase().includes(termo) ||
      (produto.variedade ?? "").toLowerCase().includes(termo);

    const combinaCategoria =
      categoriaSelecionada === "todas" ||
      produto.categoria === categoriaSelecionada;

    const naSafra = estaNaSafra(produto.safra, mesAtual);
    const combinaSafra = !apenasNaSafra || naSafra;

    return combinaBusca && combinaCategoria && combinaSafra;
  });

  return (
    <section className="pagina-catalogo">
      <h1>Catálogo da AgroFeira</h1>

      <div className="filtros-catalogo">
        <div className="campo-filtro">
          <label htmlFor="busca-catalogo">Buscar por nome ou variedade</label>
          <input
            ref={inputBuscaRef}
            id="busca-catalogo"
            type="search"
            placeholder="Ex.: pupunha, prata... (tecla /)"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="campo-filtro">
          <label htmlFor="categoria-catalogo">Categoria</label>
          <select
            id="categoria-catalogo"
            value={categoriaSelecionada}
            onChange={(e) => setCategoriaSelecionada(e.target.value)}
          >
            <option value="todas">Todas</option>
            {Array.isArray(categorias) &&
              categorias.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nome}
                </option>
              ))}
          </select>
        </div>

        <label className="campo-checkbox">
          <input
            type="checkbox"
            checked={apenasNaSafra}
            onChange={(e) => setApenasNaSafra(e.target.checked)}
          />
          Só o que está na safra
        </label>
      </div>

      {carregando && <p>Carregando produtos...</p>}

      {!carregando && erro && (
        <div className="estado-erro">
          <p>Não foi possível carregar o catálogo: {erro}</p>
          <button type="button" onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {!carregando && !erro && (
        <>
          <p className="contagem-catalogo">
            {listaFiltrada.length}{" "}
            {listaFiltrada.length === 1 ? "produto" : "produtos"}
          </p>

          {listaFiltrada.length === 0 ? (
            <p className="estado-vazio">
              Nenhum produto encontrado com esses filtros.
            </p>
          ) : (
            <div className="grade-produtos">
              {listaFiltrada.map((produto) => {
                const naSafra = estaNaSafra(produto.safra, mesAtual);
                const esgotado = produto.estoque === 0;

                return (
                  <article
                    key={produto.id}
                    className="cartao-produto"
                    data-esgotado={esgotado ? "sim" : "nao"}
                  >
                    <Link className="cartao-produto__link" to={`/produto/${produto.id}`}>git add
                      <img
                        src={produto.foto}
                        alt={produto.fotoAlt}
                        className="cartao-produto__foto"
                      />
                      <div className="cartao-produto__info">
                        <h2>{produto.nome}</h2>
                        {produto.variedade && (
                          <p className="cartao-produto__variedade">
                            {produto.variedade}
                          </p>
                        )}
                        <p className="cartao-produto__produtor">
                          {produto.produtorNome}
                        </p>
                        <p className="cartao-produto__preco">
                          {formatarReais(produto.precoCentavos)} por{" "}
                          {produto.unidadeNome}
                        </p>
                        <div className="cartao-produto__selos">
                          <span
                            className={`selo ${naSafra ? "selo--safra" : "selo--fora-safra"
                              }`}
                          >
                            {naSafra ? "Na safra" : "Fora da safra"}
                          </span>
                          {esgotado && (
                            <span className="selo selo--esgotado">
                              Esgotado
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}