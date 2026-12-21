// src/utils/formatters.ts
const MESES_EXTENSO: Record<number, string> = {
  1: "janeiro",
  2: "fevereiro",
  3: "março",
  4: "abril",
  5: "maio",
  6: "junho",
  7: "julho",
  8: "agosto",
  9: "setembro",
  10: "outubro",
  11: "novembro",
  12: "dezembro",
};

export function formatarSafra(
  inicio = 12,
  fim = 4,
  fallback?: string
): string {
  if (fallback) return fallback;
  const m1 = MESES_EXTENSO[inicio];
  const m2 = MESES_EXTENSO[fim];
  if (!m1 || !m2) return "Safra não informada";
  return `de ${m1} a ${m2}`;
}

export function formatarMoedaBRL(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function passoQuantidade(unidade: string): number {
  return unidade === "kg" ? 0.5 : 1;
}