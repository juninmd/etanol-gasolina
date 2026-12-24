import {LIMITE_ETANOL} from './calculo';
import {Precos} from './precos';

export type TetoLocal = {
  uf: string;
  nome: string;
  gasolina: number;
  etanol: number;
  /** Preço máximo do etanol para compensar pela regra dos 70%. */
  teto: number;
  /** Distância em R$/L entre o teto e o preço atual; negativa quando passou do teto. */
  folga: number;
  /** Folga sobre o teto em %; negativa quando o etanol está acima do teto. */
  economiaPct: number;
  compensa: boolean;
};

export type AnaliseTeto = {
  nacionais: TetoLocal;
  estados: TetoLocal[];
  total: number;
  compensam: number;
};

export const tetoEtanol = (gasolina: number) => gasolina * LIMITE_ETANOL;

const montar = (
  uf: string,
  nome: string,
  gasolina: number,
  etanol: number,
): TetoLocal => {
  const teto = tetoEtanol(gasolina);
  const folga = teto - etanol;
  return {
    uf,
    nome,
    gasolina,
    etanol,
    teto,
    folga,
    economiaPct: (folga / teto) * 100,
    compensa: folga >= -1e-9,
  };
};

/** Teto do etanol por estado, do maior ao menor ganho frente à gasolina. */
export function analisarTeto(precos: Precos): AnaliseTeto {
  const nacionais = montar(
    'BR',
    'Brasil',
    precos.brasil.gasolina,
    precos.brasil.etanol,
  );
  const estados = precos.estados
    .map((e) => montar(e.uf, e.nome, e.gasolina, e.etanol))
    .sort((a, b) => b.economiaPct - a.economiaPct || a.uf.localeCompare(b.uf));
  return {
    nacionais,
    estados,
    total: estados.length,
    compensam: estados.filter((e) => e.compensa).length,
  };
}
