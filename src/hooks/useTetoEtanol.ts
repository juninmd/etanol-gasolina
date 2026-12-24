import {useEffect, useState} from 'react';
import {AnaliseTeto, analisarTeto} from '../lib/teto';
import {carregarPrecos} from '../services/precos.service';

/** Teto do etanol por estado a partir dos preços atuais da ANP. */
export default function useTetoEtanol() {
  const [analise, setAnalise] = useState<AnaliseTeto | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarPrecos().then(({precos}) => {
      if (ativo) {
        setAnalise(analisarTeto(precos));
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  return analise;
}
