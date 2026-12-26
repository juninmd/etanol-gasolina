import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {View} from 'react-native';
import Medidor, {posicaoPct} from '../Medidor';
import ResultadoCard from '../ResultadoCard';
import {compararCombustiveis} from '../../lib/calculo';

describe('Medidor', () => {
  it('anda para o lado do etanol quando ele fica mais barato e para nas pontas', () => {
    expect(posicaoPct(0.7)).toBeCloseTo(50);
    expect(posicaoPct(0.6)).toBeGreaterThan(posicaoPct(0.7));
    expect(posicaoPct(0.2)).toBe(100);
    expect(posicaoPct(1.4)).toBe(0);
  });

  it('descreve a posição para leitor de tela', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Medidor limite={0.768} razao={0.656} />);
    });
    expect(tree.root.findAllByType(View)[0].props.accessibilityLabel).toBe(
      'O etanol está a 65,6% do preço da gasolina e compensa até 76,8%.',
    );
  });
});

describe('ResultadoCard (cor do vencedor)', () => {
  const fundo = (precoEtanol: number) => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ResultadoCard
          resultado={compararCombustiveis({precoGasolina: 6.5, precoEtanol})}
        />,
      );
    });
    return tree.root.findAllByType(View)[0].props.style[1].backgroundColor;
  };

  it('muda quando a resposta muda', () => {
    expect(fundo(4.2)).not.toBe(fundo(4.9));
  });
});
