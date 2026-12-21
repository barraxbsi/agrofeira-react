export const CHAVE_CARRINHO = "agrofeira_carrinho_v1";

export function arredondarDecimo(valor) {
  return Math.round(valor * 10) / 10;
}

export function validarQuantidadeItem({
  quantidadeBruta,
  unidadeDetalhe,
  estoque,
  quantidadeAtualNoCarrinho = 0,
}) {
  const textoNormalizado =
    typeof quantidadeBruta === "string"
      ? quantidadeBruta.trim().replace(",", ".")
      : quantidadeBruta;
  const quantidade = Number(textoNormalizado);

  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    return { ok: false, motivo: "Informe uma quantidade maior que zero." };
  }

  const fracionavel = Boolean(unidadeDetalhe?.fracionavel);
  const nomeUnidade = unidadeDetalhe?.nome ?? "unidade";

  if (!fracionavel && !Number.isInteger(quantidade)) {
    return {
      ok: false,
      motivo: `A unidade ${nomeUnidade} não se vende fracionada.`,
    };
  }

  const quantidadeAjustada = fracionavel
    ? arredondarDecimo(quantidade)
    : quantidade;

  if (quantidadeAjustada <= 0) {
    return { ok: false, motivo: "Informe uma quantidade maior que zero." };
  }

  const totalFinal = fracionavel
    ? arredondarDecimo(quantidadeAtualNoCarrinho + quantidadeAjustada)
    : quantidadeAtualNoCarrinho + quantidadeAjustada;

  if (totalFinal > estoque) {
    return {
      ok: false,
      motivo: `Só há ${estoque} em estoque.`,
    };
  }

  return {
    ok: true,
    quantidade: quantidadeAjustada,
    totalFinal,
  };
}

export function inicializarCarrinho() {
  try {
    const salvo = localStorage.getItem(CHAVE_CARRINHO);
    if (!salvo) return [];
    const parsed = JSON.parse(salvo);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function carrinhoReducer(estado, acao) {
  switch (acao.type) {
    case "adicionar": {
      const { produto, quantidade } = acao;
      if (!produto || Number(produto.estoque) <= 0) return estado;

      const existente = estado.find((item) => item.id === produto.id);
      const qtdAtual = existente ? existente.quantidade : 0;

      const validacao = validarQuantidadeItem({
        quantidadeBruta: quantidade,
        unidadeDetalhe: produto.unidadeDetalhe,
        estoque: produto.estoque,
        quantidadeAtualNoCarrinho: qtdAtual,
      });

      if (!validacao.ok) return estado;

      if (existente) {
        return estado.map((item) =>
          item.id === produto.id
            ? { ...item, quantidade: validacao.totalFinal }
            : item
        );
      }

      const retrato = {
        id: produto.id,
        nome: produto.nome,
        variedade: produto.variedade ?? "",
        precoCentavos: produto.precoCentavos,
        estoque: produto.estoque,
        unidadeDetalhe: produto.unidadeDetalhe ?? {
          id: produto.unidade ?? "un",
          nome: produto.unidadeNome ?? "unidade",
          plural: produto.unidadeNome ?? "unidades",
          fracionavel: false,
          passo: 1,
        },
        produtor: produto.produtor ?? {
          id: produto.produtorId,
          nome: produto.produtorNome,
          pedidoMinimoCentavos: 0,
        },
        quantidade: validacao.quantidade,
      };

      return [...estado, retrato];
    }

    case "alterarQuantidade": {
      const { id, quantidade } = acao;
      const item = estado.find((entry) => entry.id === id);
      if (!item) return estado;

      const textoNormalizado =
        typeof quantidade === "string"
          ? quantidade.trim().replace(",", ".")
          : quantidade;
      const num = Number(textoNormalizado);

      if (!Number.isFinite(num) || num <= 0) {
        return estado.filter((entry) => entry.id !== id);
      }

      const validacao = validarQuantidadeItem({
        quantidadeBruta: num,
        unidadeDetalhe: item.unidadeDetalhe,
        estoque: item.estoque,
        quantidadeAtualNoCarrinho: 0,
      });

      if (!validacao.ok) return estado;

      return estado.map((entry) =>
        entry.id === id
          ? { ...entry, quantidade: validacao.quantidade }
          : entry
      );
    }

    case "remover":
      return estado.filter((entry) => entry.id !== acao.id);

    case "esvaziar":
      return [];

    default:
      return estado;
  }
}