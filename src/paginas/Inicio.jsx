import { Link } from "react-router";
import { useApi } from "../hooks/useApi.js";

const URL_TEMPO =
  "https://api.open-meteo.com/v1/forecast" +
  "?latitude=-2.99&longitude=-47.35" +
  "&daily=temperature_2m_max,precipitation_probability_max" +
  "&timezone=America%2FBelem&forecast_days=7";

function acharIndiceSabado(datas = []) {
  return datas.findIndex((data) => new Date(`${data}T12:00`).getDay() === 6);
}

export function Inicio() {
  const { dados, carregando, erro, recarregar } = useApi(URL_TEMPO);

  const daily = dados?.daily;
  const indiceSabado = Array.isArray(daily?.time)
    ? acharIndiceSabado(daily.time)
    : -1;

  const dataSabado = indiceSabado >= 0 ? daily.time[indiceSabado] : null;
  const tempMax =
    indiceSabado >= 0 ? daily.temperature_2m_max?.[indiceSabado] : null;
  const chanceChuva =
    indiceSabado >= 0 ? daily.precipitation_probability_max?.[indiceSabado] : null;

  const tempFormatada =
    typeof tempMax === "number" ? tempMax.toLocaleString("pt-BR") : null;

  return (
    <section className="pagina-inicio">
      <h1>AgroFeira</h1>
      <p>
        Feira local com frutas da região, farinha, mel e produtos direto de
        quem produz em Paragominas e comunidades vizinhas.
      </p>
      <Link className="botao-link" to="/catalogo">
        Ir para o catálogo
      </Link>

      <section className="previsao-sabado" aria-labelledby="titulo-tempo">
        <h2 id="titulo-tempo">Tempo no próximo sábado</h2>

        {carregando && <p>Carregando previsão do tempo...</p>}

        {!carregando && erro && (
          <div className="estado-erro">
            <p>Não foi possível carregar a previsão ({erro}).</p>
            <button type="button" onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        )}

        {!carregando && !erro && dataSabado && (
          <dl className="dados-tempo">
            <div>
              <dt>Data</dt>
              <dd>
                {new Date(`${dataSabado}T12:00`).toLocaleDateString("pt-BR")}
              </dd>
            </div>
            <div>
              <dt>Temperatura máxima</dt>
              <dd>{tempFormatada !== null ? `${tempFormatada} °C` : "—"}</dd>
            </div>
            <div>
              <dt>Chance de chuva</dt>
              <dd>{chanceChuva !== null ? `${chanceChuva}%` : "—"}</dd>
            </div>
          </dl>
        )}
      </section>
    </section>
  );
}