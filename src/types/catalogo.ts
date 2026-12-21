// src/types/catalogo.ts
export type UnidadeVenda = "kg" | "un" | "maço" | "caixa" | string;

export interface ProdutoResumo {
  id: number | string;
  nome: string;
  variedade?: string;
  preco: number;
  unidade: UnidadeVenda;
  estoque: number;
  foto: string;
}

export interface ProdutoDetalhe extends ProdutoResumo {
  descricao: string;
  conservacao: string;
  safraInicio?: number; // ex.: 12 (dezembro)
  safraFim?: number;    // ex.: 4 (abril)
  safraTexto?: string;
  selo?: string;
  produtorId: number | string;
  produtorNome: string;
}

export interface PontoRetirada {
  id?: string;
  nome: string;
  endereco?: string;
  horario?: string;
}

export interface ProdutorDetalhe {
  id: number | string;
  nome: string;
  comunidade: string;
  pedidoMinimo: number;
  formasPagamento: string[];
  pontosRetirada: (string | PontoRetirada)[];
  produtos: ProdutoResumo[];
}