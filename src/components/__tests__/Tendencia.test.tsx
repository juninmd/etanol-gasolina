import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text, View} from 'react-native';
import {folga, Semana} from '../../lib/tendencia';
import Tendencia from '../Tendencia';

const semana = (inicio: string, etanol: number): Semana => ({
  inicio,
  gasolina: 6,
  etanol,
  razao: etanol / 6,
  melhor: folga(etanol / 6) >= 0 ? 'etanol' : 'gasolina',
});

const montar = (semanas: Semana[]) => {
  let t!: renderer.ReactTestRenderer;
  act(() => {
    t = renderer.create(
      <Tendencia local="Franca" tendencia={{cidade: 'Franca', semanas}} />,
    );
  });
  return {
    texto: () =>
      t.root
        .findAllByType(Text)
        .map((x) => [x.props.children].flat().join(''))
        .join('|'),
    semana: (rotulo: string) =>
      t.root.findAll(
        (n) =>
          String(n.props.accessibilityLabel).startsWith(rotulo) &&
          typeof n.props.onPress === 'function',
      )[0],
    alturas: () =>
      t.root
        .findAllByType(View)
        .map((v) =>
          [v.props.style].flat(3).find((s: any) => s?.height > 0 && 'top' in s),
        )
        .filter(Boolean)
        .map((s: any) => s.top + s.height),
  };
};

describe('Tendencia', () => {
  const semanas = [
    semana('2026-11-29', 3.3),
    semana('2026-12-06', 3.9),
    semana('2026-12-13', 4.5),
  ];

  it('mostra a última semana e troca ao tocar em outra', () => {
    const t = montar(semanas);
    expect(t.texto()).toContain('Últimas 3 semanas: Franca');
    expect(t.texto()).toContain(
      'Semana de 13/12: gasolina R$ 6,00 · etanol R$ 4,50 (75%)',
    );
    act(() => t.semana('Semana de 29/11').props.onPress());
    expect(t.texto()).toContain(
      'Semana de 29/11: gasolina R$ 6,00 · etanol R$ 3,30 (55%)',
    );
  });

  it('explica a linha conforme o lado das barras', () => {
    expect(montar(semanas).texto()).toContain(
      'acima da linha, etanol compensa',
    );
    expect(montar(semanas.slice(0, 2)).texto()).toContain(
      '70%, onde vira gasolina',
    );
    expect(montar(semanas.slice(2)).texto()).toContain('70%, onde vira etanol');
  });

  it('nenhuma barra sai da área do gráfico', () => {
    montar(semanas)
      .alturas()
      .forEach((fim: number) => expect(fim).toBeLessThanOrEqual(112.01));
  });
});
