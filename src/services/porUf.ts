const BASE =
  'https://raw.githubusercontent.com/juninmd/etanol-gasolina/master/data';

/**
 * Leitor de data/<pasta>/<UF>.json com cache e uma busca por vez para cada UF.
 * Devolve null se o arquivo estiver indisponível ou fora do formato.
 */
export function criarLeitorPorUf<T>(
  pasta: string,
  validar: (dados: unknown) => T | null,
) {
  const cache = new Map<string, T>();
  const emAndamento = new Map<string, Promise<T | null>>();

  const baixar = async (
    uf: string,
    buscar: typeof fetch,
    tempoLimiteMs: number,
  ): Promise<T | null> => {
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), tempoLimiteMs);
    try {
      const resposta = await buscar(`${BASE}/${pasta}/${uf}.json`, {
        signal: controle.signal,
      });
      const dados = resposta.ok ? validar(await resposta.json()) : null;
      if (dados) {
        cache.set(uf, dados);
      }
      return dados;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    async carregar(
      uf: string,
      buscar: typeof fetch = fetch,
      tempoLimiteMs = 10000,
    ): Promise<T | null> {
      const guardado = cache.get(uf);
      if (guardado) {
        return guardado;
      }
      const pendente = emAndamento.get(uf);
      if (pendente) {
        return pendente;
      }
      const promessa = baixar(uf, buscar, tempoLimiteMs);
      emAndamento.set(uf, promessa);
      try {
        return await promessa;
      } finally {
        emAndamento.delete(uf);
      }
    },
    limpar() {
      cache.clear();
      emAndamento.clear();
    },
  };
}
