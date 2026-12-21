import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";

const API_BASE = "https://fab-araujo.github.io/2026.2-LPS-BSI-PGM/api";

const MESES = {
  1: "janeiro",
  2: "fevereiro",
  3: "março",
  4: "abril",
  5: "maio",
  6: "junho",
  7: "julho",
  8: "agosto",
  9: "setembro",
  10: "outubro",
  11: "novembro",
  12: "dezembro",
};

function formatarSafra(produto) {
  if (produto.safraTexto) return produto.safraTexto;

  const inicioNum = produto.safra?.inicio ?? produto.safraInicio ?? 12;
  const fimNum = produto.safra?.fim ?? produto.safraFim ?? 4;
  const inicio = MESES[inicioNum] ?? inicioNum;
  const fim = MESES[fimNum] ?? fimNum;

  return `de ${inicio} a ${fim}`;
}

function obterPrecoReais(produto) {
  if (typeof produto.precoCentavos === "number") {
    return produto.precoCentavos / 100;
  }
  return Number(produto.preco ?? 0);
}

export function DetalheProduto({ onAdicionarCarrinho }) {
  const { id } = useParams();
  const url = id
    ? `${API_BASE}/produtos/${encodeURIComponent(id)}.json`
    : null;
  const { data: produto, status, loading, error } = useApi(url);

  const produtorId = produto?.produtor?.id ?? produto?.produtorId;
  const produtorNome =
    produto?.produtor?.nome ?? produto?.produtorNome ?? "Produtor local";
  const unidade = produto?.unidade ?? produto?.unidadeNome ?? "un";
  const estoque = Number(produto?.estoque ?? 0);
  const esgotado = !produto || estoque <= 0;

  const step = useMemo(() => {
    if (!produto) return 1;
    if (typeof produto.unidadeDetalhe?.passo === "number") {
      return produto.unidadeDetalhe.passo;
    }
    if (produto.unidadeDetalhe?.fracionavel) return 0.5;
    return unidade === "kg" || unidade === "litro" ? 0.5 : 1;
  }, [produto, unidade]);

  const [quantidade, setQuantidade] = useState(1);
  const [aviso, setAviso] = useState("");

  // Sincroniza quantidade inicial e limpa aviso ao trocar de produto ou passo.
  useEffect(() => {
    if (!produto) return;
    setQuantidade(estoque > 0 ? Math.min(step, estoque) : 0);
    setAviso("");
  }, [produto, estoque, step]);

  if (loading) return <p>Carregando produto...</p>;

  if (status === 404 || (!loading && !error && !produto)) {
    return (
      <section>
        <h1>Produto não encontrado</h1>
        <Link to="/catalogo">Voltar para o catálogo</Link>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <h1>Erro ao carregar produto</h1>
        <p>{error}</p>
        <Link to="/catalogo">Voltar para o catálogo</Link>
      </section>
    );
  }

  const precoReais = obterPrecoReais(produto);
  const etiquetas = Array.isArray(produto.etiquetas) ? produto.etiquetas : [];

  function handleAdicionar() {
    if (esgotado || !produto) return;
    onAdicionarCarrinho?.({ produto, quantidade });
    setAviso(`Adicionado ${quantidade} ${unidade} ao carrinho.`);
  }

  return (
    <article>
      <img
        src={produto.foto}
        alt={produto.fotoAlt || produto.nome}
      />
      <h1>{produto.nome}</h1>
      {produto.variedade && <p>Variedade: {produto.variedade}</p>}
      {produto.descricao && <p>{produto.descricao}</p>}
      {produto.conservacao && <p>Conservação: {produto.conservacao}</p>}
      <p>
        Preço: R$ {precoReais.toFixed(2).replace(".", ",")} por {unidade}
      </p>
      <p>Safra: {formatarSafra(produto)}</p>
      {produto.selo && <p>Selo: {produto.selo}</p>}
      {etiquetas.length > 0 && <p>Etiquetas: {etiquetas.join(", ")}</p>}
      <p>
        Produtor:{" "}
        {produtorId ? (
          <Link to={`/produtor/${produtorId}`}>{produtorNome}</Link>
        ) : (
          produtorNome
        )}
      </p>

      <label htmlFor="qtd">Quantidade ({unidade})</label>
      <input
        id="qtd"
        type="number"
        min={step}
        max={estoque}
        step={step}
        disabled={esgotado}
        value={esgotado ? 0 : quantidade}
        onChange={(e) => {
          const val = Number(e.target.value);
          if (Number.isNaN(val)) return;
          setQuantidade(Math.max(step, Math.min(val, estoque)));
        }}
      />

      <button type="button" disabled={esgotado} onClick={handleAdicionar}>
        {esgotado ? "Esgotado" : "Adicionar ao carrinho"}
      </button>

      {aviso && <p>{aviso}</p>}
    </article>
  );
}