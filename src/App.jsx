import { useEffect, useMemo, useReducer } from "react";
import { Route, Routes } from "react-router";
import { Layout } from "./componentes/Layout.jsx";
import { CarrinhoContext } from "./contextos/CarrinhoContext.js";
import {
  carrinhoReducer,
  CHAVE_CARRINHO,
  inicializarCarrinho,
} from "./contextos/carrinhoReducer.js";
import { TemaContext } from "./contextos/TemaContext.js";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { Carrinho } from "./paginas/Carrinho.jsx";
import { Catalogo } from "./paginas/Catalogo.jsx";
import { DetalheProduto } from "./paginas/DetalheProduto.jsx";
import { Inicio } from "./paginas/Inicio.jsx";
import { NaoEncontrado } from "./paginas/NaoEncontrado.jsx";
import { PedidoDetalhe } from "./paginas/PedidoDetalhe.jsx";
import { Pedidos } from "./paginas/Pedidos.jsx";
import { Produtor } from "./paginas/Produtor.jsx";

function obterTemaInicial() {
  if (typeof window === "undefined") return "claro";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "escuro"
    : "claro";
}

export function App() {
  const [tema, setTema] = useLocalStorage("agrofeira_tema_v1", obterTemaInicial);
  const [itens, dispatch] = useReducer(
    carrinhoReducer,
    undefined,
    inicializarCarrinho
  );

  // Sincroniza o carrinho do reducer com o localStorage a cada alteração
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens));
    } catch {
      // Ignora erros de escrita do localStorage
    }
  }, [itens]);

  const valorTema = useMemo(
    () => ({
      tema,
      alternarTema: () =>
        setTema((atual) => (atual === "escuro" ? "claro" : "escuro")),
    }),
    [tema, setTema]
  );

  const valorCarrinho = useMemo(
    () => ({
      itens,
      dispatch,
    }),
    [itens]
  );

  return (
    <TemaContext value={valorTema}>
      <CarrinhoContext value={valorCarrinho}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="catalogo" element={<Catalogo />} />
            <Route path="produto/:id" element={<DetalheProduto />} />
            <Route path="produtor/:id" element={<Produtor />} />
            <Route path="carrinho" element={<Carrinho />} />
            <Route path="pedido/:numero" element={<PedidoDetalhe />} />
            <Route path="pedidos" element={<Pedidos />} />
            <Route path="*" element={<NaoEncontrado />} />
          </Route>
        </Routes>
      </CarrinhoContext>
    </TemaContext>
  );
}

export default App;