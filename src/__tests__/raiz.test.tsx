import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import Raiz from '../Raiz';

const textos = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map((t) => [t.props.children].flat().join(''))
    .join('|');

describe('Raiz', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as any;
  });

  it('abre na calculadora e monta o teto só ao trocar de aba', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Raiz />);
    });
    expect(textos(tree)).toContain('Etanol ou gasolina?');
    expect(textos(tree)).not.toContain('Etanol compensa em');

    const abaTeto = tree.root.findAll(
      (n) =>
        n.props.accessibilityLabel === 'Teto do etanol' &&
        typeof n.props.onPress === 'function',
    )[0];
    await act(async () => {
      abaTeto.props.onPress();
    });
    expect(textos(tree)).toContain('Teto do etanol');
    expect(textos(tree)).toContain('Etanol compensa em');
    expect(textos(tree)).toContain('Calculadora');
    act(() => tree.unmount());
  });

  it('mantém a calculadora montada ao visitar as últimas semanas', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Raiz />);
    });
    expect(textos(tree)).not.toContain('onde você abastece?');
    const aba = tree.root.findAll(
      (n) =>
        n.props.accessibilityLabel === 'Últimas semanas' &&
        typeof n.props.onPress === 'function',
    )[0];
    await act(async () => {
      aba.props.onPress();
    });
    expect(textos(tree)).toContain('onde você abastece?');
    expect(textos(tree)).toContain('Etanol ou gasolina?');
    act(() => tree.unmount());
  });
});
