export const CHAVE_PEDIDOS = "agrofeira_pedidos_v1";

export function lerPedidosSalvos() {
  try {
    const bruto = localStorage.getItem(CHAVE_PEDIDOS);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buscarPedidoPorNumero(numero) {
  const pedidos = lerPedidosSalvos();
  return pedidos.find((pedido) => String(pedido.numero) === String(numero)) ?? null;
}