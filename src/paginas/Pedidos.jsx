import { Link } from "react-router";
import { lerPedidosSalvos } from "../utilitarios/pedidosStorage.js";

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

export function Pedidos() {
  const pedidos = lerPedidosSalvos();
  const ordenados = [...pedidos].sort((a, b) => {
    const tempoA = new Date(a.criadoEm || 0).getTime() || Number(a.numero) || 0;
    const tempoB = new Date(b.criadoEm || 0).getTime() || Number(b.numero) || 0;
    return tempoB - tempoA;
  });

  return (
    <section className="pagina-pedidos">
      <h1>Meus pedidos</h1>

      {ordenados.length === 0 ? (
        <div className="estado-vazio">
          <p>Você ainda não fez nenhum pedido nesta AgroFeira.</p>
          <Link to="/catalogo">Explorar catálogo</Link>
        </div>
      ) : (
        <ul className="lista-pedidos">
          {ordenados.map((pedido) => (
            <li key={pedido.numero} className="cartao-pedido">
              <div className="cartao-pedido__topo">
                <strong>Pedido #{pedido.numero}</strong>
                <span>{formatarDataHora(pedido.criadoEm)}</span>
              </div>

              <p className="cartao-pedido__total">
                Total: <strong>{formatarReais(pedido.totalCentavos ?? 0)}</strong>
              </p>

              <Link to={`/pedido/${pedido.numero}`}>Ver resumo</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}