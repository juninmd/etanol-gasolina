import {
  folga,
  Historico,
  montarTendencia,
  resumirTendencia,
  validarHistorico,
} from '../tendencia';

const semanas = ['2026-11-15', '2026-11-29', '2026-12-06', '2026-12-13'];
const historico: Historico = {
  semanas,
  locais: {
    '': [
      [6, 4.5],
      [6, 4.5],
      [6, 4.5],
      [6, 4.5],
    ],
    Franca: [
      [6, 3],
      [6, 3.3],
      [6, 3.6],
      [6, 3.9],
    ],
    Batatais: [[6, 3], null, null, [6, 3.9]],
  },
};
const razoes = (...r: number[]) => ({
  cidade: '',
  semanas: montarTendencia(
    {semanas, locais: {'': r.map((x) => [10, x * 10])}},
    [],
  )!.semanas,
});

describe('montarTendencia', () => {
  it('usa a cidade quando há semanas suficientes', () => {
    const t = montarTendencia(historico, ['Franca'])!;
    expect(t.cidade).toBe('Franca');
    expect(t.semanas[3]).toMatchObject({
      inicio: '2026-12-13',
      melhor: 'etanol',
    });
    expect(t.semanas[3].razao).toBeCloseTo(0.65);
  });

  it('sem dados da cidade, usa a cidade de referência e depois a média do estado', () => {
    expect(montarTendencia(historico, ['Adolfo', 'Franca'])!.cidade).toBe(
      'Franca',
    );
    expect(montarTendencia(historico, ['Batatais', undefined])!.cidade).toBe(
      '',
    );
  });

  it('não inventa série quando faltam semanas ou o arquivo', () => {
    const poucas = {semanas, locais: {'': historico.locais.Batatais}};
    expect(montarTendencia(poucas, [])).toBeNull();
    expect(montarTendencia(null, ['Franca'])).toBeNull();
  });
});

describe('resumirTendencia', () => {
  it.each([
    [
      [0.5, 0.55, 0.6, 0.65],
      'O etanol compensou em todas as 4 semanas. Ele perdeu vantagem: foi de 50% para 65% do preço da gasolina.',
    ],
    [
      [0.75, 0.74, 0.69, 0.68],
      'O etanol compensou em 2 de 4 semanas. Ele ganhou vantagem: foi de 75% para 68% do preço da gasolina.',
    ],
    [
      [0.8, 0.8, 0.8, 0.805],
      'A gasolina compensou em todas as 4 semanas e segue estável, perto de 80,5% do preço da gasolina.',
    ],
  ])('%j', (valores, frase) => {
    expect(resumirTendencia(razoes(...valores))).toBe(frase);
  });

  it('folga é positiva quando o etanol compensa', () => {
    expect(folga(0.65)).toBeCloseTo(5);
    expect(folga(0.75)).toBeCloseTo(-5);
  });
});

describe('validarHistorico', () => {
  it('aceita o formato gerado e recusa o resto', () => {
    expect(validarHistorico(historico)).toBe(historico);
    for (const ruim of [
      null,
      [],
      {semanas},
      {semanas, locais: {'': [[6, 4]]}},
      {semanas: ['x'], locais: {'': [[6, -1]]}},
      {semanas: ['x'], locais: {'': [['6', 4]]}},
    ]) {
      expect(validarHistorico(ruim)).toBeNull();
    }
  });
});
