import { useEffect, useState } from "react";

export function useLocalStorage(chave, valorInicial) {
  const [valor, setValor] = useState(() => {
    try {
      const guardado = localStorage.getItem(chave);
      if (guardado !== null) {
        return JSON.parse(guardado);
      }
    } catch {
      // Ignora erros de leitura do localStorage
    }
    return typeof valorInicial === "function" ? valorInicial() : valorInicial;
  });

  // Sincroniza o estado com o localStorage sempre que o valor muda
  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Ignora erros de escrita do localStorage
    }
  }, [chave, valor]);

  return [valor, setValor];
}