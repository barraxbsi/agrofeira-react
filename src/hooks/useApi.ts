import { useCallback, useEffect, useState } from "react";

export interface ApiState<T> {
  data: T | null;
  status: number | null;
  loading: boolean;
  error: string | null;
  // aliases em português para compatibilidade com Inicio.jsx / Catalogo.jsx
  dados: T | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => void;
}

export function useApi<T>(url: string | null): ApiState<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({
    data: null as T | null,
    status: null as number | null,
    loading: Boolean(url),
    error: null as string | null,
  });

  const recarregar = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!url) {
      setState({ data: null, status: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    let active = true;

    setState((prev) => ({
      data: prev.data,
      status: null,
      loading: true,
      error: null,
    }));

    (async () => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!active) return;

        const status = res.status;

        if (status === 404) {
          setState({ data: null, status: 404, loading: false, error: null });
          return;
        }

        if (!res.ok) {
          setState({
            data: null,
            status,
            loading: false,
            error: `Falha ao carregar dados (HTTP ${status}).`,
          });
          return;
        }

        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.includes("application/json")) {
          setState({
            data: null,
            status,
            loading: false,
            error: "Resposta inesperada do servidor (não é JSON).",
          });
          return;
        }

        const json = (await res.json()) as T;
        if (!active) return;

        setState({ data: json, status, loading: false, error: null });
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;

        const message =
          err instanceof Error ? err.message : "Erro de rede ao consultar API.";
        setState({ data: null, status: null, loading: false, error: message });
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, tick]);

  return {
    ...state,
    dados: state.data,
    carregando: state.loading,
    erro: state.error,
    recarregar,
  };
}