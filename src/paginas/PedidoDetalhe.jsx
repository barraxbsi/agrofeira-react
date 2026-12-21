import { Link, useParams } from "react-router";
import { buscarPedidoPorNumero } from "../utilitarios/pedidosStorage.js";

function formatarReais(centavos) {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarDataHora(iso) {
  if (!iso) return "Data não informada";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "Data não informada";
  return data.toLocaleString("pt-BR");
}

export function PedidoDetalhe() {
  const { numero } = useParams();
  const pedido = buscarPedidoPorNumero(numero);

  if (!pedido) {
    return (
      <section className="pagina-pedido-detalhe">
        <h1>Pedido não encontrado</h1>
        <p>
          Não encontramos nenhum pedido com o número <strong>{numero}</strong>{" "}
          neste navegador.
        </p>
        <div className="acoes-nao-encontrado">
          <Link to="/pedidos">Ver meus pedidos</Link>
          <Link to="/catalogo">Voltar ao catálogo</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="pagina-pedido-detalhe">
      <h1>Resumo do pedido #{pedido.numero}</h1>
      <p>
        <strong>Data:</strong> {formatarDataHora(pedido.criadoEm)}
      </p>

      <section aria-labelledby="dados-comprador">
        <h2 id="dados-comprador">Comprador</h2>
        <p>{pedido.comprador?.nome}</p>
        <p>{pedido.comprador?.telefone}</p>
      </section>

      <section aria-labelledby="dados-entrega">
        <h2 id="dados-entrega">Retirada ou entrega</h2>
        <p>
          <strong>{pedido.ponto?.nome}</strong>
          {pedido.ponto?.quando ? ` — ${pedido.ponto.quando}` : ""}
        </p>
        {pedido.ponto?.tipo === "entrega" && pedido.enderecoEntrega && (
          <p>
            Endereço: {pedido.enderecoEntrega.logradouro},{" "}
            {pedido.enderecoEntrega.bairro} — {pedido.enderecoEntrega.localidade}/
            {pedido.enderecoEntrega.uf} (CEP {pedido.enderecoEntrega.cep})
          </p>
        )}
      </section>

      <section aria-labelledby="itens-pedido">
        <h2 id="itens-pedido">Itens</h2>
        <ul className="lista-resumo-itens">
          {(pedido.itens ?? []).map((item) => (
            <li key={item.id}>
              <span>
                {item.nome}
                {item.variedade ? ` (${item.variedade})` : ""} —{" "}
                {item.quantidade} {item.unidadeDetalhe?.nome ?? "un"}
              </span>
              <strong>
                {formatarReais(
                  item.subtotalCentavos ??
                    Math.round(item.precoCentavos * item.quantidade)
                )}
              </strong>
            </li>
          ))}
        </ul>
      </section>

      <p className="total-pedido">
        Total: <strong>{formatarReais(pedido.totalCentavos ?? 0)}</strong>
      </p>

      <div className="acoes-pedido">
        <Link to="/pedidos">Voltar para Meus pedidos</Link>
        <Link to="/catalogo">Continuar comprando</Link>
      </div>
    </section>
  );
}