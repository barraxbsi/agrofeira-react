import { useApi } from "../hooks/useApi.js";

const API_BASE = "https://fab-araujo.github.io/2026.2-LPS-BSI-PGM/api";

export function SeletorEntrega({
  produtoresNoCarrinho,
  pontoIdSelecionado,
  onSelecionarPonto,
  cepTexto,
  onChangeCep,
  onStatusEndereco,
}) {
  const {
    dados: pontos,
    carregando: carregandoPontos,
    erro: erroPontos,
    recarregar: recarregarPontos,
  } = useApi(`${API_BASE}/pontos-retirada.json`);

  // Pontos que atendem TODOS os produtores presentes no carrinho (sem useEffect)
  const pontosDisponiveis = Array.isArray(pontos)
    ? pontos.filter((ponto) => {
        const atendidos = Array.isArray(ponto.produtores) ? ponto.produtores : [];
        return produtoresNoCarrinho.every((idProdutor) =>
          atendidos.includes(idProdutor)
        );
      })
    : [];

  // Se o carrinho mudar e o ponto deixar de atender todos, trata como nenhum escolhido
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

  // Calcula o estado do endereço durante a renderização e informa ao pai via callback se precisar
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

  // Sincronização leve opcional via prop de leitura no Carrinho (evite setState em useEffect)
  if (onStatusEndereco) {
    onStatusEndereco({
      pontoEfetivo,
      enderecoValido,
      carregandoCep,
      mensagemCep,
    });
  }

  return (
    <fieldset className="seletor-entrega">
      <legend>Retirada ou entrega</legend>

      {carregandoPontos && <p>Carregando pontos de retirada e entrega...</p>}

      {!carregandoPontos && erroPontos && (
        <div className="estado-erro">
          <p>Erro ao carregar pontos: {erroPontos}</p>
          <button type="button" onClick={recarregarPontos}>
            Tentar de novo
          </button>
        </div>
      )}

      {!carregandoPontos && !erroPontos && pontosDisponiveis.length === 0 && (
        <p role="alert" className="aviso-entrega">
          Nenhum ponto atende todos os produtores do carrinho ao mesmo tempo.
          Considere separar o pedido por produtor.
        </p>
      )}

      {!carregandoPontos && !erroPontos && pontosDisponiveis.length > 0 && (
        <div className="lista-pontos">
          {pontosDisponiveis.map((ponto) => {
            const marcado = pontoEfetivo?.id === ponto.id;

            return (
              <label key={ponto.id} className="opcao-ponto">
                <input
                  type="radio"
                  name="pontoEntrega"
                  checked={marcado}
                  onChange={() => onSelecionarPonto(ponto.id)}
                />
                <span>
                  <strong>{ponto.nome}</strong>
                  {ponto.quando ? ` — ${ponto.quando}` : ""}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {pontoEfetivo?.tipo === "entrega" && (
        <div className="bloco-cep">
          <label htmlFor="cep-entrega">CEP para entrega em Paragominas</label>
          <input
            id="cep-entrega"
            type="text"
            inputMode="numeric"
            placeholder="Ex.: 68625-440"
            value={cepTexto}
            onChange={(e) => onChangeCep(e.target.value)}
          />

          {mensagemCep && (
            <p role="status" className="mensagem-cep">
              {mensagemCep}
            </p>
          )}

          {enderecoValido && (
            <p className="endereco-confirmado">
              <strong>Endereço confirmado:</strong> {enderecoValido.logradouro},{" "}
              {enderecoValido.bairro} — {enderecoValido.localidade}/
              {enderecoValido.uf}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}