import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
const url = id
  ? `${import.meta.env.BASE_URL}produtos/${encodeURIComponent(id)}.json`
  : null;

function formatarSafra(produto) {
  if (produto.safraTexto) return produto.safraTexto;
  const meses = {
    1: "janeiro", 2: "fevereiro", 3: "março", 4: "abril",
    5: "maio", 6: "junho", 7: "julho", 8: "agosto",
    9: "setembro", 10: "outubro", 11: "novembro", 12: "dezembro",
  };
  const inicio = meses[produto.safraInicio ?? 12];
  const fim = meses[produto.safraFim ?? 4];
  return `de ${inicio} a ${fim}`;
}

export function DetalheProduto({ onAdicionarCarrinho }) {

  
  const { id } = useParams();
  const url = id
  ? `${import.meta.env.BASE_URL}produtos/${encodeURIComponent(id)}.json`
  : null;
  const { data: produto, status, loading, error } = useApi(url);

  const esgotado = !produto || Number(produto.estoque) <= 0;
  const step = produto?.unidade === "kg" ? 0.5 : 1;

  const [quantidade, setQuantidade] = useState(1);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!produto) return;
    setQuantidade(produto.estoque > 0 ? Math.min(step, produto.estoque) : 0);
    setAviso("");
  }, [produto, step]);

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

  function handleAdicionar() {
    if (esgotado || !produto) return;
    onAdicionarCarrinho?.({ produto, quantidade });
    setAviso(`Adicionado ${quantidade} ${produto.unidade} ao carrinho.`);
  }

  return (
    <article>
      <img src={produto.foto} alt={produto.nome} />
      <h1>{produto.nome}</h1>
      {produto.variedade && <p>Variedade: {produto.variedade}</p>}
      <p>{produto.descricao}</p>
      <p>Conservação: {produto.conservacao}</p>
      <p>Preço: R$ {Number(produto.preco).toFixed(2).replace(".", ",")}</p>
      <p>Safra: {formatarSafra(produto)}</p>
      {produto.selo && <p>Selo: {produto.selo}</p>}
      <p>
        Produtor:{" "}
        <Link to={`/produtor/${produto.produtorId}`}>{produto.produtorNome}</Link>
      </p>

      <label htmlFor="qtd">Quantidade ({produto.unidade})</label>
      <input
        id="qtd"
        type="number"
        min={step}
        max={produto.estoque}
        step={step}
        disabled={esgotado}
        value={esgotado ? 0 : quantidade}
        onChange={(e) => {
          const val = Number(e.target.value);
          if (Number.isNaN(val)) return;
          setQuantidade(Math.max(step, Math.min(val, produto.estoque)));
        }}
      />

      <button type="button" disabled={esgotado} onClick={handleAdicionar}>
        {esgotado ? "Esgotado" : "Adicionar ao carrinho"}
      </button>

      {aviso && <p>{aviso}</p>}
    </article>
  );
}