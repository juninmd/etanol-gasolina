import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import historicoSp from '../../../data/historico/SP.json';
import historicoBr from '../../../data/historico/BR.json';
import {limparCacheHistorico} from '../../services/tendencia.service';
import Seletor from '../Seletor';
import UltimasSemanas from '../UltimasSemanas';

const arquivos: Record<string, unknown> = {
  'historico/SP.json': historicoSp,
  'historico/BR.json': historicoBr,
};

const abrir = async (rede: boolean) => {
  global.fetch = jest.fn((url: string) => {
    const achado = Object.keys(arquivos).find((a) => url.endsWith(a));
    return rede && achado
      ? Promise.resolve({ok: true, json: async () => arquivos[achado]})
      : Promise.reject(new Error('offline'));
  }) as any;
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(<UltimasSemanas />);
  });
  return {
    texto: () =>
      t.root
        .findAllByType(Text)
        .map((x) => [x.props.children].flat().join(''))
        .join('|'),
    escolher: (rotulo: string, valor: string) =>
      act(async () =>
        t.root
          .findAllByType(Seletor)
          .find((s) => s.props.rotulo === rotulo)!
          .props.onChange(valor),
      ),
    fechar: () => act(() => t.unmount()),
  };
};

describe('UltimasSemanas', () => {
  beforeEach(limparCacheHistorico);

  it('abre no Brasil e troca para o estado e a cidade', async () => {
    const tela = await abrir(true);
    expect(tela.texto()).toContain('semanas: média do Brasil');
    await tela.escolher('Estado', 'SP');
    expect(tela.texto()).toContain('semanas: média de São Paulo');
    await tela.escolher('Cidade', 'Franca');
    expect(tela.texto()).toContain('semanas: Franca');
    expect(tela.texto()).not.toContain('pesquisou pouco');
    tela.fechar();
  });

  it('avisa quando os preços são de outro lugar', async () => {
    const tela = await abrir(true);
    await tela.escolher('Estado', 'SP');
    await tela.escolher('Cidade', 'Cristais Paulista');
    expect(tela.texto()).toContain(
      'A ANP pesquisou pouco Cristais Paulista nas últimas semanas. Preços de: Franca.',
    );
    tela.fechar();
  });

  it('sem rede, diz que precisa de internet', async () => {
    const tela = await abrir(false);
    expect(tela.texto()).toContain('Ele precisa de internet');
    tela.fechar();
  });
});
