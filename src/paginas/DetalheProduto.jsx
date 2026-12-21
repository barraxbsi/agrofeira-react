import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { CarrinhoContext } from "../contextos/CarrinhoContext.js";
import { validarQuantidadeItem } from "../contextos/carrinhoReducer.js";
import { useApi } from "../hooks/useApi.js";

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

function obterPrecoCentavos(produto) {
  if (typeof produto.precoCentavos === "number") {
    return produto.precoCentavos;
  }
  const reais = Number(produto.preco ?? 0);
  return Number.isFinite(reais) ? Math.round(reais * 100) : 0;
}

export function DetalheProduto({ onAdicionarCarrinho }) {
  const { id } = useParams();
  const { dispatch } = useContext(CarrinhoContext);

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

  const unidadeDetalhe = useMemo(() => {
    if (!produto) return undefined;
    if (produto.unidadeDetalhe) return produto.unidadeDetalhe;
    const fracionavel = unidade === "kg" || unidade === "litro";
    return {
      id: unidade,
      nome: unidade,
      plural: unidade,
      fracionavel,
      passo: fracionavel ? 0.5 : 1,
    };
  }, [produto, unidade]);

  const step = useMemo(() => {
    if (!produto) return 1;
    if (typeof unidadeDetalhe?.passo === "number") {
      return unidadeDetalhe.passo;
    }
    return unidadeDetalhe?.fracionavel ? 0.5 : 1;
  }, [produto, unidadeDetalhe]);

  const [quantidadeTexto, setQuantidadeTexto] = useState("1");
  const [aviso, setAviso] = useState("");
  const [erroQtd, setErroQtd] = useState("");

  useEffect(() => {
    if (!produto) return;
    const inicial = estoque > 0 ? Math.min(step, estoque) : 0;
    setQuantidadeTexto(String(inicial).replace(".", ","));
    setAviso("");
    setErroQtd("");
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

  const precoCentavos = obterPrecoCentavos(produto);
  const precoReais = precoCentavos / 100;
  const etiquetas = Array.isArray(produto.etiquetas) ? produto.etiquetas : [];

  function handleAdicionar() {
    if (esgotado || !produto) return;

    const validacao = validarQuantidadeItem({
      quantidadeBruta: quantidadeTexto,
      unidadeDetalhe,
      estoque,
      quantidadeAtualNoCarrinho: 0,
    });

    if (!validacao.ok) {
      setErroQtd(validacao.motivo);
      setAviso("");
      return;
    }

    const produtoNormalizado = {
      ...produto,
      precoCentavos,
      estoque,
      unidadeDetalhe,
      produtor: produto.produtor ?? {
        id: produtorId,
        nome: produtorNome,
        pedidoMinimoCentavos: 0,
      },
    };

    if (dispatch) {
      dispatch({
        type: "adicionar",
        produto: produtoNormalizado,
        quantidade: validacao.quantidade,
      });
    }

    onAdicionarCarrinho?.({
      produto: produtoNormalizado,
      quantidade: validacao.quantidade,
    });

    setErroQtd("");
    setAviso(`Adicionado ${validacao.quantidade} ${unidade} ao carrinho.`);
  }

  return (
    <article>
      <img src={produto.foto} alt={produto.fotoAlt || produto.nome} />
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
        type="text"
        inputMode="decimal"
        disabled={esgotado}
        value={esgotado ? "0" : quantidadeTexto}
        onChange={(e) => {
          setQuantidadeTexto(e.target.value);
          if (erroQtd) setErroQtd("");
        }}
      />

      <button type="button" disabled={esgotado} onClick={handleAdicionar}>
        {esgotado ? "Esgotado" : "Adicionar ao carrinho"}
      </button>

      {erroQtd && <p role="alert">{erroQtd}</p>}
      {aviso && <p>{aviso}</p>}
    </article>
  );
}