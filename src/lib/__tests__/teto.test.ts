import {analisarTeto, tetoEtanol} from '../teto';
import {Precos} from '../precos';

const estado = (uf: string, gasolina: number, etanol: number) => ({
  uf,
  nome: `Estado ${uf}`,
  gasolina,
  etanol,
  municipios: [],
});

const precos = (estados: Precos['estados']): Precos => ({
  fonte: 'ANP',
  fonteUrl: 'https://example.com',
  semana: {inicio: '2026-12-13', fim: '2026-12-19'},
  brasil: {gasolina: 6.5, etanol: 4.2},
  estados,
});

describe('tetoEtanol', () => {
  it('calcula 70% do preço da gasolina', () => {
    expect(tetoEtanol(6.5)).toBeCloseTo(4.55, 10);
    expect(tetoEtanol(5)).toBeCloseTo(3.5, 10);
  });
});

describe('analisarTeto', () => {
  it('classifica etanol abaixo e acima do teto com folga realista', () => {
    const analise = analisarTeto(
      precos([estado('SP', 6.5, 4.2), estado('RJ', 6.5, 4.9)]),
    );
    const sp = analise.estados.find((e) => e.uf === 'SP')!;
    const rj = analise.estados.find((e) => e.uf === 'RJ')!;
    expect(sp.teto).toBeCloseTo(4.55, 10);
    expect(sp.folga).toBeCloseTo(0.35, 10);
    expect(sp.compensa).toBe(true);
    expect(sp.economiaPct).toBeCloseTo((0.35 / 4.55) * 100, 10);
    expect(rj.folga).toBeCloseTo(-0.35, 10);
    expect(rj.compensa).toBe(false);
    expect(rj.economiaPct).toBeCloseTo((-0.35 / 4.55) * 100, 10);
  });

  it('trata empate exato no teto como compensação', () => {
    const analise = analisarTeto(precos([estado('MG', 6.5, 4.55)]));
    expect(analise.estados[0].compensa).toBe(true);
    expect(analise.estados[0].folga).toBeCloseTo(0, 10);
  });

  it('ordena pelo maior ganho e resume quantos estados compensam', () => {
    const analise = analisarTeto(
      precos([
        estado('RJ', 6.5, 4.9),
        estado('AC', 7.4, 4.9),
        estado('SP', 6.5, 4.2),
      ]),
    );
    expect(analise.estados.map((e) => e.uf)).toEqual(['SP', 'AC', 'RJ']);
    expect(analise.total).toBe(3);
    expect(analise.compensam).toBe(2);
    expect(analise.nacionais.uf).toBe('BR');
    expect(analise.nacionais.nome).toBe('Brasil');
    expect(analise.nacionais.teto).toBeCloseTo(4.55, 10);
  });

  it('desempata estados com o mesmo ganho pela UF', () => {
    const analise = analisarTeto(
      precos([estado('SP', 6.5, 4.2), estado('MG', 6.5, 4.2)]),
    );
    expect(analise.estados.map((e) => e.uf)).toEqual(['MG', 'SP']);
  });

  it('funciona sem estados', () => {
    const analise = analisarTeto(precos([]));
    expect(analise.estados).toEqual([]);
    expect(analise.total).toBe(0);
    expect(analise.compensam).toBe(0);
  });
});
