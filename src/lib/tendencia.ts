import {melhorPelaRegra, Combustivel, LIMITE_ETANOL} from './calculo';
import {formatarPct} from './precos';

type Par = [gasolina: number, etanol: number];

/** Formato de data/historico/<UF>.json; a cidade vazia é a média do estado. */
export type Historico = {
  semanas: string[];
  locais: Record<string, (Par | null)[]>;
};

export type Semana = {
  inicio: string;
  gasolina: number;
  etanol: number;
  /** Preço do etanol dividido pelo da gasolina. */
  razao: number;
  melhor: Combustivel;
};

export type Tendencia = {
  /** Cidade dos preços; vazio quando é a média do estado ou do Brasil. */
  cidade: string;
  semanas: Semana[];
};

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const parValido = (p: unknown): p is Par | null =>
  p === null ||
  (Array.isArray(p) &&
    p.length === 2 &&
    p.every((n) => Number.isFinite(n) && n > 0 && n < 50));

/** Aceita só JSON no formato esperado; qualquer outra coisa vira null. */
export function validarHistorico(dados: unknown): Historico | null {
  if (!objeto(dados) || !objeto(dados.locais)) {
    return null;
  }
  const {semanas, locais} = dados;
  const ok =
    Array.isArray(semanas) &&
    semanas.every((s) => typeof s === 'string') &&
    Object.values(locais).every(
      (l) =>
        Array.isArray(l) && l.length === semanas.length && l.every(parValido),
    );
  return ok ? (dados as Historico) : null;
}

/** Com menos semanas que isso não dá para falar em tendência. */
const MINIMO = 4;

/**
 * Semanas pesquisadas do primeiro local de `cidades` com dados suficientes;
 * sem nenhum, a média do estado.
 */
export function montarTendencia(
  historico: Historico | null,
  cidades: (string | null | undefined)[],
): Tendencia | null {
  for (const cidade of [...cidades, '']) {
    const precos = historico?.locais[cidade ?? ''] ?? [];
    const semanas = precos.flatMap((par, i) => {
      if (!par) {
        return [];
      }
      const [gasolina, etanol] = par;
      return {
        inicio: historico!.semanas[i],
        gasolina,
        etanol,
        razao: etanol / gasolina,
        melhor: melhorPelaRegra(gasolina, etanol),
      };
    });
    if (semanas.length >= MINIMO) {
      return {cidade: cidade ?? '', semanas};
    }
  }
  return null;
}

/** Folga do etanol em pontos: positiva quando ele compensa pela regra dos 70%. */
export const folga = (razao: number) => (LIMITE_ETANOL - razao) * 100;

/** Resume a série em uma frase, sem prever o que vem depois. */
export function resumirTendencia({semanas}: Tendencia): string {
  const total = semanas.length;
  const etanol = semanas.filter((s) => s.melhor === 'etanol').length;
  const [de, para] = [semanas[0].razao, semanas[total - 1].razao];
  const placar =
    etanol === total
      ? `O etanol compensou em todas as ${total} semanas`
      : etanol === 0
        ? `A gasolina compensou em todas as ${total} semanas`
        : `O etanol compensou em ${etanol} de ${total} semanas`;
  const pontos = Math.abs(para - de) * 100;
  if (pontos < 1) {
    return `${placar} e segue estável, perto de ${formatarPct(
      para,
    )} do preço da gasolina.`;
  }
  return `${placar}. Ele ${
    para > de ? 'perdeu' : 'ganhou'
  } vantagem: foi de ${formatarPct(de)} para ${formatarPct(
    para,
  )} do preço da gasolina.`;
}
