import {useEffect, useRef, useState} from 'react';
import {guardar, lerGuardado} from '../services/guardado.service';

/** Consumo do carro (km/l), lembrado entre uma abertura e outra. */
export default function useConsumo() {
  const [consumo, setConsumo] = useState({gasolina: '', etanol: ''});
  const digitado = useRef(false);

  useEffect(() => {
    let ativo = true;
    lerGuardado('consumo').then((salvo) => {
      if (ativo && salvo && !digitado.current) {
        setConsumo(salvo);
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  const digitar = (campo: 'gasolina' | 'etanol') => (texto: string) => {
    digitado.current = true;
    const novo = {...consumo, [campo]: texto};
    setConsumo(novo);
    guardar('consumo', novo.gasolina || novo.etanol ? novo : null);
  };

  return {
    kmGasolina: consumo.gasolina,
    kmEtanol: consumo.etanol,
    setKmGasolina: digitar('gasolina'),
    setKmEtanol: digitar('etanol'),
  };
}
