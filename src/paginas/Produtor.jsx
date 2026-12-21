import { Link, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
const url = id
  ? `${import.meta.env.BASE_URL}produtos/${encodeURIComponent(id)}.json`
  : null;

function formatarBRL(valor) {
  return Number(valor ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function renderPonto(ponto, index) {
  if (typeof ponto === "string") {
    return <li key={index}>{ponto}</li>;
  }
  return (
    <li key={ponto.id ?? index}>
      <strong>{ponto.nome}</strong>
      {ponto.endereco && <span> — {ponto.endereco}</span>}
      {ponto.horario && <span> ({ponto.horario})</span>}
    </li>
  );
}

export function Produtor() {
  const { id } = useParams();
  const url = id
  ? `${import.meta.env.BASE_URL}produtores/${encodeURIComponent(id)}.json`
  : null;
  const { data: produtor, status, loading, error } = useApi(url);

  if (loading) {
    return <p role="status">Carregando produtor...</p>;
  }

  if (status === 404 || (!loading && !error && !produtor)) {
    return (
      <section>
        <h1>Produtor não encontrado</h1>
        <p>O produtor solicitado não existe ou foi removido.</p>
        <Link to="/catalogo">Voltar para o catálogo</Link>
      </section>
    );
  }

  if (error) {
    return (
      <section role="alert">
        <h1>Erro ao carregar produtor</h1>
        <p>{error}</p>
        <Link to="/catalogo">Voltar para o catálogo</Link>
      </section>
    );
  }

  const formasPagamento = produtor.formasPagamento ?? produtor.formas_pagamento ?? [];
  const pontosRetirada = produtor.pontosRetirada ?? produtor.pontos_retirada ?? [];
  const produtos = produtor.produtos ?? [];

  return (
    <section>
      <header>
        <h1>{produtor.nome}</h1>
        <p>
          <strong>Comunidade:</strong> {produtor.comunidade}
        </p>
        <p>
          <strong>Pedido mínimo:</strong>{" "}
          {formatarBRL(produtor.pedidoMinimo ?? produtor.pedido_minimo)}
        </p>
      </header>

      <div>
        <h2>Formas de pagamento</h2>
        <ul>
          {formasPagamento.map((forma) => (
            <li key={forma}>{forma}</li>
          ))}
        </ul>
      </div>

      <div>
        <h2>Pontos de retirada</h2>
        <ul>{pontosRetirada.map(renderPonto)}</ul>
      </div>

      <div>
        <h2>Produtos</h2>
        {produtos.length === 0 ? (
          <p>Nenhum produto cadastrado para este produtor.</p>
        ) : (
          <ul>
            {produtos.map((produto) => (
              <li key={produto.id}>
                <Link to={`/produto/${produto.id}`}>
                  {produto.foto && <img src={produto.foto} alt={produto.nome} />}
                  <span>{produto.nome}</span>
                  <span>
                    {" "}
                    — {formatarBRL(produto.preco)}
                    {produto.unidade ? ` / ${produto.unidade}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}