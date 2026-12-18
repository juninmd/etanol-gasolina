import {ListaPostos, validarPostos} from '../lib/postos';

const BASE =
  'https://raw.githubusercontent.com/juninmd/etanol-gasolina/master/data/postos';

const cache = new Map<string, ListaPostos>();
const emAndamento = new Map<string, Promise<ListaPostos | null>>();

async function buscarUf(
  uf: string,
  buscar: typeof fetch,
  tempoLimiteMs: number,
): Promise<ListaPostos | null> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), tempoLimiteMs);
  try {
    const resposta = await buscar(`${BASE}/${uf}.json`, {
      signal: controle.signal,
    });
    const lista = resposta.ok ? validarPostos(await resposta.json()) : null;
    if (lista) {
      cache.set(uf, lista);
    }
    return lista;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Postos da UF com preços da ANP; null se estiver indisponível. */
export async function carregarPostos(
  uf: string,
  buscar: typeof fetch = fetch,
  tempoLimiteMs = 10000,
): Promise<ListaPostos | null> {
  const guardado = cache.get(uf);
  if (guardado) {
    return guardado;
  }
  const pendente = emAndamento.get(uf);
  if (pendente) {
    return pendente;
  }
  const promessa = buscarUf(uf, buscar, tempoLimiteMs);
  emAndamento.set(uf, promessa);
  try {
    return await promessa;
  } finally {
    emAndamento.delete(uf);
  }
}

export const limparCachePostos = () => {
  cache.clear();
  emAndamento.clear();
};
