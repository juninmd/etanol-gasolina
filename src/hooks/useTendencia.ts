import {useEffect, useState} from 'react';
import {Historico, montarTendencia, Tendencia} from '../lib/tendencia';
import {Estado} from '../lib/precos';
import {carregarHistorico} from '../services/tendencia.service';

type Busca =
  | {situacao: 'carregando' | 'indisponivel'}
  | {
      situacao: 'pronto';
      tendencia: Tendencia;
      /** De onde são os preços mostrados. */
      local: string;
      /** Preenchido quando a cidade escolhida não tem pesquisa suficiente. */
      aviso: string | null;
    };

/** Histórico das últimas semanas no local escolhido, ou no Brasil. */
export default function useTendencia(
  estado: Estado | undefined,
  cidade: string | null,
): Busca {
  const uf = estado?.uf ?? 'BR';
  const [carga, setCarga] = useState<{
    uf: string;
    historico: Historico | null;
  } | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarHistorico(uf).then((historico) => {
      if (ativo) {
        setCarga({uf, historico});
      }
    });
    return () => {
      ativo = false;
    };
  }, [uf]);

  if (carga?.uf !== uf) {
    return {situacao: 'carregando'};
  }
  const municipio = estado?.municipios.find((m) => m.nome === cidade);
  const tendencia = montarTendencia(carga.historico, [cidade, municipio?.ref]);
  if (!tendencia) {
    return {situacao: 'indisponivel'};
  }
  const media = estado ? `média de ${estado.nome}` : 'média do Brasil';
  const local = tendencia.cidade || media;
  return {
    situacao: 'pronto',
    tendencia,
    local,
    aviso:
      cidade && tendencia.cidade !== cidade
        ? `A ANP pesquisou pouco ${cidade} nas últimas semanas. Preços de: ${local}.`
        : null,
  };
}
