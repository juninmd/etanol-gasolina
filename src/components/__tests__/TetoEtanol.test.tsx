import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import TetoEtanol from '../TetoEtanol';
import dados from '../../../data/precos.json';
import {analisarTeto} from '../../lib/teto';
import {formatarReais} from '../../lib/precos';

const textos = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map((t) => [t.props.children].flat().join(''))
    .join('|');

describe('TetoEtanol', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as any;
  });

  it('mostra o resumo e os estados ordenados com o teto de cada um', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<TetoEtanol />);
    });
    const analise = analisarTeto(dados as any);
    const saida = textos(tree);
    expect(saida).toContain(
      `Etanol compensa em ${analise.compensam} de ${analise.total} estados`,
    );
    expect(saida).toContain('Média nacional: gasolina');
    expect(saida).toContain(
      `Teto ${formatarReais(analise.estados[0].teto)}`,
    );
    expect(saida).toContain('Compensa');
    expect(saida).toContain('Acima do teto');
    act(() => tree.unmount());
  });

  it('mostra carregando antes de os preços chegarem', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TetoEtanol />);
    });
    expect(textos(tree)).toContain('Carregando preços da ANP');
    act(() => tree.unmount());
  });
});
