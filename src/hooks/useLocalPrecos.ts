import {useEffect, useMemo, useRef, useState} from 'react';
import {precoParaTexto, resolverPreco, temPreco} from '../lib/precos';
import {guardar, lerGuardado} from '../services/guardado.service';
import {Carregamento, carregarPrecos} from '../services/precos.service';

export const BRASIL = 'BR';

/** Carrega os preços da ANP e mantém estado, cidade e preços digitados. */
export default function useLocalPrecos() {
  const [dados, setDados] = useState<Carregamento | null>(null);
  const [uf, setUf] = useState<string | null>(null);
  const [cidade, setCidade] = useState<string | null>(null);
  const [gasolina, setGasolina] = useState('');
  const [etanol, setEtanol] = useState('');
  // Campos que o usuário já digitou: a carga inicial não pode sobrescrevê-los.
  const digitado = useRef({gasolina: false, etanol: false});

  const digitarGasolina = (texto: string) => {
    digitado.current.gasolina = true;
    setGasolina(texto);
  };
  const digitarEtanol = (texto: string) => {
    digitado.current.etanol = true;
    setEtanol(texto);
  };

  const preencher = (g: number, e: number) => {
    setGasolina(precoParaTexto(g));
    setEtanol(precoParaTexto(e));
  };

  useEffect(() => {
    let ativo = true;
    Promise.all([carregarPrecos(), lerGuardado('local')]).then(
      ([carregado, salvo]) => {
        if (!ativo) {
          return;
        }
        setDados(carregado);
        // Volta para onde a pessoa abastece; um local que saiu da lista é ignorado.
        const estadoSalvo = carregado.precos.estados.find(
          (item) => item.uf === salvo?.uf,
        );
        const cidadeSalva = estadoSalvo?.municipios.find(
          (m) => m.nome === salvo?.cidade,
        );
        setUf(estadoSalvo?.uf ?? null);
        setCidade(cidadeSalva?.nome ?? null);
        const {gasolina: g, etanol: e} = estadoSalvo
          ? resolverPreco(estadoSalvo, cidadeSalva)
          : carregado.precos.brasil;
        if (!digitado.current.gasolina) {
          setGasolina(precoParaTexto(g));
        }
        if (!digitado.current.etanol) {
          setEtanol(precoParaTexto(e));
        }
      },
    );
    return () => {
      ativo = false;
    };
  }, []);

  const precos = dados?.precos ?? null;
  const estado = precos?.estados.find((e) => e.uf === uf);

  const opcoesEstado = useMemo(
    () => [
      {valor: BRASIL, rotulo: 'Brasil (média nacional)'},
      ...(precos?.estados ?? []).map((e) => ({
        valor: e.uf,
        rotulo: `${e.nome} (${e.uf})`,
      })),
    ],
    [precos],
  );
  const opcoesCidade = useMemo(
    () =>
      (estado?.municipios ?? []).map((m) => ({
        valor: m.nome,
        rotulo: temPreco(m)
          ? m.nome
          : `${m.nome} · ${m.ref ? 'estimativa' : 'média do estado'}`,
      })),
    [estado],
  );

  const escolherEstado = (valor: string) => {
    setCidade(null);
    const escolhido = precos?.estados.find((e) => e.uf === valor);
    setUf(escolhido ? valor : null);
    guardar('local', escolhido ? {uf: valor, cidade: null} : null);
    const referencia = escolhido ?? precos?.brasil;
    if (referencia) {
      preencher(referencia.gasolina, referencia.etanol);
    }
  };

  const municipio = estado?.municipios.find((m) => m.nome === cidade);

  const escolherCidade = (nome: string) => {
    setCidade(nome);
    const escolhida = estado?.municipios.find((m) => m.nome === nome);
    if (estado && escolhida) {
      guardar('local', {uf: estado.uf, cidade: nome});
      const {gasolina: g, etanol: e} = resolverPreco(estado, escolhida);
      preencher(g, e);
    }
  };

  return {
    dados,
    precos,
    estado,
    uf,
    cidade,
    gasolina,
    etanol,
    setGasolina: digitarGasolina,
    setEtanol: digitarEtanol,
    opcoesEstado,
    opcoesCidade,
    escolherEstado,
    escolherCidade,
    preencher,
    aviso: estado ? resolverPreco(estado, municipio).aviso : null,
  };
}
