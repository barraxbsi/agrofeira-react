import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router";
import { SeletorEntrega } from "../componentes/SeletorEntrega.jsx";
import { CarrinhoContext } from "../contextos/CarrinhoContext.js";
import { validarQuantidadeItem } from "../contextos/carrinhoReducer.js";
import { useApi } from "../hooks/useApi.js";

const API_BASE = "https://fab-araujo.github.io/2026.2-LPS-BSI-PGM/api";
const CHAVE_PEDIDOS = "agrofeira_pedidos_v1";

function formatarReais(centavos) {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function subtotalItemCentavos(item) {
  return Math.round(item.precoCentavos * item.quantidade);
}

function lerPedidosSalvos() {
  try {
    const bruto = localStorage.getItem(CHAVE_PEDIDOS);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function Carrinho() {
  const { itens, dispatch } = useContext(CarrinhoContext);
  const navigate = useNavigate();

  const [errosLinha, setErrosLinha] = useState({});
  const [pontoIdSelecionado, setPontoIdSelecionado] = useState(null);
  const [cepTexto, setCepTexto] = useState("");
  const [nomeComprador, setNomeComprador] = useState("");
  const [telefoneComprador, setTelefoneComprador] = useState("");

  const { dados: pontos } = useApi(`${API_BASE}/pontos-retirada.json`);

  // Agrupamento e subtotais calculados na renderização (sem useEffect)
  const gruposMap = new Map();

  for (const item of itens) {
    const produtor = item.produtor ?? {};
    const produtorId = produtor.id ?? "sem-produtor";

    if (!gruposMap.has(produtorId)) {
      gruposMap.set(produtorId, {
        produtorId,
        nome: produtor.nome ?? "Produtor",
        pedidoMinimoCentavos: produtor.pedidoMinimoCentavos ?? 0,
        itens: [],
        subtotalCentavos: 0,
      });
    }

    const grupo = gruposMap.get(produtorId);
    grupo.itens.push(item);
    grupo.subtotalCentavos += subtotalItemCentavos(item);
  }

  const grupos = Array.from(gruposMap.values());
  const totalGeralCentavos = grupos.reduce(
    (acc, grupo) => acc + grupo.subtotalCentavos,
    0
  );

  const produtoresNoCarrinho = grupos
    .map((grupo) => grupo.produtorId)
    .filter((id) => id !== "sem-produtor");

  const pontosDisponiveis = Array.isArray(pontos)
    ? pontos.filter((ponto) => {
        const atendidos = Array.isArray(ponto.produtores) ? ponto.produtores : [];
        return produtoresNoCarrinho.every((idProdutor) =>
          atendidos.includes(idProdutor)
        );
      })
    : [];

  // Ponto efetivo derivado na renderização (sem efeito para limpar escolha antiga)
  const pontoEfetivo =
    pontosDisponiveis.find((p) => String(p.id) === String(pontoIdSelecionado)) ??
    null;

  const cepDigitos = cepTexto.replace(/\D/g, "");
  const urlViaCep =
    pontoEfetivo?.tipo === "entrega" && cepDigitos.length === 8
      ? `https://viacep.com.br/ws/${cepDigitos}/json/`
      : null;

  const {
    dados: dadosCep,
    carregando: carregandoCep,
    erro: erroCep,
  } = useApi(urlViaCep);

  let enderecoValido = null;
  let mensagemCep = null;

  if (pontoEfetivo?.tipo === "entrega") {
    if (cepDigitos.length < 8) {
      mensagemCep = "Digite um CEP com 8 dígitos para consultar a entrega.";
    } else if (carregandoCep) {
      mensagemCep = "Consultando CEP no ViaCEP...";
    } else if (erroCep) {
      mensagemCep = "Não foi possível consultar o CEP agora.";
    } else if (dadosCep?.erro) {
      mensagemCep = "CEP não encontrado";
    } else if (dadosCep && dadosCep.localidade !== "Paragominas") {
      mensagemCep = "Entregamos só em Paragominas";
    } else if (dadosCep?.localidade === "Paragominas") {
      enderecoValido = {
        cep: cepDigitos,
        logradouro: dadosCep.logradouro || "Rua não informada",
        bairro: dadosCep.bairro || "Bairro não informado",
        localidade: dadosCep.localidade,
        uf: dadosCep.uf || "PA",
      };
    }
  }

  const produtoresAbaixoMinimo = grupos.filter(
    (grupo) =>
      grupo.pedidoMinimoCentavos > 0 &&
      grupo.subtotalCentavos < grupo.pedidoMinimoCentavos
  );

  const telefoneDigitos = telefoneComprador.replace(/\D/g, "");

  // Lista do que falta para finalizar (calculada durante a renderização)
  const pendencias = [];

  if (itens.length === 0) {
    pendencias.push("Carrinho vazio.");
  }
  if (nomeComprador.trim().length === 0) {
    pendencias.push("Nome do comprador em branco.");
  }
  if (telefoneDigitos.length < 10) {
    pendencias.push("Telefone com menos de 10 dígitos.");
  }
  if (!pontoEfetivo) {
    pendencias.push("Nenhum ponto de retirada ou entrega escolhido.");
  }
  if (pontoEfetivo?.tipo === "entrega" && !enderecoValido) {
    pendencias.push("CEP de entrega em Paragominas não confirmado.");
  }
  if (produtoresAbaixoMinimo.length > 0) {
    pendencias.push(
      `Produtor abaixo do pedido mínimo: ${produtoresAbaixoMinimo
        .map((g) => g.nome)
        .join(", ")}.`
    );
  }

  const podeFinalizar = pendencias.length === 0;

  function aoAlterarQuantidade(item, valorTexto) {
    const validacao = validarQuantidadeItem({
      quantidadeBruta: valorTexto,
      unidadeDetalhe: item.unidadeDetalhe,
      estoque: item.estoque,
      quantidadeAtualNoCarrinho: 0,
    });

    if (!validacao.ok) {
      setErrosLinha((prev) => ({ ...prev, [item.id]: validacao.motivo }));
      return;
    }

    setErrosLinha((prev) => {
      const copia = { ...prev };
      delete copia[item.id];
      return copia;
    });

    dispatch({
      type: "alterarQuantidade",
      id: item.id,
      quantidade: validacao.quantidade,
    });
  }

  function aoFinalizarPedido(e) {
    e.preventDefault();
    if (!podeFinalizar) return;

    const numero = String(Date.now());
    const novoPedido = {
      numero,
      criadoEm: new Date().toISOString(),
      comprador: {
        nome: nomeComprador.trim(),
        telefone: telefoneComprador.trim(),
      },
      ponto: {
        id: pontoEfetivo.id,
        nome: pontoEfetivo.nome,
        tipo: pontoEfetivo.tipo,
        quando: pontoEfetivo.quando ?? "",
      },
      enderecoEntrega: pontoEfetivo.tipo === "entrega" ? enderecoValido : null,
      itens: itens.map((item) => ({
        ...item,
        subtotalCentavos: subtotalItemCentavos(item),
      })),
      totalCentavos: totalGeralCentavos,
    };

    const pedidosAtuais = lerPedidosSalvos();
    const atualizados = [novoPedido, ...pedidosAtuais];

    try {
      localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(atualizados));
    } catch {
      // Ignora falha de escrita no localStorage
    }

    dispatch({ type: "esvaziar" });
    navigate(`/pedido/${numero}`);
  }

  return (
    <section className="pagina-carrinho">
      <h1>Carrinho</h1>

      {itens.length === 0 ? (
        <div className="estado-vazio">
          <p>Seu carrinho está vazio.</p>
          <Link to="/catalogo">Ir para o catálogo</Link>
        </div>
      ) : (
        <>
          <div className="acoes-carrinho">
            <button
              type="button"
              onClick={() => {
                setErrosLinha({});
                dispatch({ type: "esvaziar" });
              }}
            >
              Esvaziar carrinho
            </button>
          </div>

          <div className="grupos-produtor">
            {grupos.map((grupo) => {
              const abaixoMinimo =
                grupo.pedidoMinimoCentavos > 0 &&
                grupo.subtotalCentavos < grupo.pedidoMinimoCentavos;

              return (
                <section
                  key={grupo.produtorId}
                  className="grupo-produtor"
                  aria-label={`Itens de ${grupo.nome}`}
                >
                  <header className="grupo-produtor__cabecalho">
                    <h2>
                      <Link to={`/produtor/${grupo.produtorId}`}>
                        {grupo.nome}
                      </Link>
                    </h2>
                    {grupo.pedidoMinimoCentavos > 0 && (
                      <p className="pedido-minimo">
                        Pedido mínimo:{" "}
                        {formatarReais(grupo.pedidoMinimoCentavos)}
                      </p>
                    )}
                  </header>

                  <ul className="lista-itens-carrinho">
                    {grupo.itens.map((item) => {
                      const unidade = item.unidadeDetalhe ?? {};
                      const passo = unidade.passo ?? 1;
                      const rotuloUnidade =
                        item.quantidade === 1
                          ? unidade.nome ?? "unidade"
                          : unidade.plural ?? unidade.nome ?? "unidades";

                      return (
                        <li key={item.id} className="item-carrinho">
                          <div className="item-carrinho__info">
                            <Link to={`/produto/${item.id}`}>
                              <strong>{item.nome}</strong>
                            </Link>
                            {item.variedade && <span> ({item.variedade})</span>}
                            <p>
                              Unitário: {formatarReais(item.precoCentavos)} /{" "}
                              {unidade.nome ?? "un"} · Estoque: {item.estoque}
                            </p>
                          </div>

                          <div className="item-carrinho__controles">
                            <label htmlFor={`qtd-${item.id}`}>
                              Quantidade ({rotuloUnidade})
                            </label>
                            <input
                              id={`qtd-${item.id}`}
                              type="number"
                              min={passo}
                              max={item.estoque}
                              step={passo}
                              key={`${item.id}-${item.quantidade}`}
                              defaultValue={item.quantidade}
                              onBlur={(e) =>
                                aoAlterarQuantidade(item, e.target.value)
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                dispatch({ type: "remover", id: item.id })
                              }
                            >
                              Remover
                            </button>
                          </div>

                          {errosLinha[item.id] && (
                            <p role="alert" className="erro-validacao">
                              {errosLinha[item.id]}
                            </p>
                          )}

                          <p className="item-carrinho__subtotal">
                            Subtotal: {formatarReais(subtotalItemCentavos(item))}
                          </p>
                        </li>
                      );
                    })}
                  </ul>

                  <footer className="grupo-produtor__rodape">
                    <p>
                      Subtotal {grupo.nome}:{" "}
                      <strong>{formatarReais(grupo.subtotalCentavos)}</strong>
                    </p>
                    {abaixoMinimo && (
                      <p role="alert" className="aviso-minimo">
                        Atenção: o subtotal deste produtor não atingiu o pedido
                        mínimo de {formatarReais(grupo.pedidoMinimoCentavos)}.
                      </p>
                    )}
                  </footer>
                </section>
              );
            })}
          </div>

          <aside className="resumo-carrinho">
            <p>
              Total geral: <strong>{formatarReais(totalGeralCentavos)}</strong>
            </p>
          </aside>
        </>
      )}

      <SeletorEntrega
        produtoresNoCarrinho={produtoresNoCarrinho}
        pontoIdSelecionado={pontoEfetivo?.id ?? null}
        onSelecionarPonto={setPontoIdSelecionado}
        cepTexto={cepTexto}
        onChangeCep={setCepTexto}
      />

      <form className="formulario-pedido" onSubmit={aoFinalizarPedido}>
        <h2>Finalizar pedido</h2>

        <div className="campo-form">
          <label htmlFor="nome-comprador">Nome completo</label>
          <input
            id="nome-comprador"
            name="nome"
            type="text"
            required
            value={nomeComprador}
            onChange={(e) => setNomeComprador(e.target.value)}
          />
        </div>

        <div className="campo-form">
          <label htmlFor="telefone-comprador">Telefone (com DDD)</label>
          <input
            id="telefone-comprador"
            name="telefone"
            type="tel"
            required
            value={telefoneComprador}
            onChange={(e) => setTelefoneComprador(e.target.value)}
          />
        </div>

        {pendencias.length > 0 && (
          <div className="pendencias-pedido" aria-live="polite">
            <p>O que falta para finalizar:</p>
            <ul>
              {pendencias.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <button type="submit" disabled={!podeFinalizar}>
          Finalizar pedido
        </button>
      </form>
    </section>
  );
}