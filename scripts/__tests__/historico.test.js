const fs = require('fs');
const path = require('path');
const {
  abrirHistorico,
  montarTendencias,
  preencherHistorico,
  registrarSemana,
} = require('../historico');

const semana = (inicio, fim, g, e) => ({
  semana: {inicio, fim},
  brasil: {gasolina: g, etanol: e},
  estados: [
    {
      uf: 'SP',
      nome: 'São Paulo',
      base: 'estado',
      gasolina: g - 0.1,
      etanol: e - 0.1,
      municipios: [
        {nome: 'Campinas', gasolina: g - 0.2, etanol: e - 0.2, postos: 8},
        {nome: 'Adolfo', ref: 'Campinas', km: 20},
      ],
    },
    {
      uf: 'AP',
      nome: 'Amapá',
      base: 'regiao',
      gasolina: g,
      etanol: e,
      municipios: [{nome: 'Macapá'}],
    },
  ],
});

describe('histórico em SQLite', () => {
  let db;
  beforeEach(() => {
    db = abrirHistorico(':memory:');
  });

  it('grava só preço medido: Brasil, estado pesquisado e cidades da ANP', () => {
    expect(
      registrarSemana(db, semana('2026-10-11', '2026-10-17', 6.5, 4.1)),
    ).toBe(true);
    const locais = db
      .prepare('SELECT uf, cidade FROM precos ORDER BY uf, cidade')
      .all()
      .map((l) => `${l.uf}|${l.cidade}`);
    expect(locais).toEqual(['|', 'SP|', 'SP|Campinas']);
  });

  it('ignora semana já registrada', () => {
    const s = semana('2026-10-11', '2026-10-17', 6.5, 4.1);
    expect(registrarSemana(db, s)).toBe(true);
    expect(registrarSemana(db, s)).toBe(false);
    expect(db.prepare('SELECT COUNT(*) n FROM semanas').get().n).toBe(1);
  });

  it('calcula a variação para a semana anterior', () => {
    registrarSemana(db, semana('2026-10-11', '2026-10-17', 6.5, 4.0));
    registrarSemana(db, semana('2026-10-18', '2026-10-24', 6.6, 3.9));
    const v = db
      .prepare(
        "SELECT * FROM variacao WHERE uf = 'SP' AND cidade = 'Campinas' ORDER BY inicio",
      )
      .all();
    expect(v[0].var_gasolina).toBeNull();
    expect(v[1]).toMatchObject({
      inicio: '2026-10-18',
      var_gasolina: 0.1,
      var_etanol: -0.1,
      var_gasolina_pct: 1.59,
      var_etanol_pct: -2.63,
    });
  });
});

describe('preencherHistorico', () => {
  let db;
  beforeEach(() => {
    db = abrirHistorico(':memory:');
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  const semanas = {
    a: semana('2026-11-29', '2026-12-05', 6.3, 4.2),
    b: semana('2026-12-06', '2026-12-12', 6.32, 4.18),
  };
  const carregar = async (link) => {
    if (!semanas[link]) {
      throw new Error('aba ESTADOS não encontrada');
    }
    return semanas[link];
  };

  it('ignora uma semana isolada que falha e resume o resultado', async () => {
    registrarSemana(db, semanas.a);
    await expect(
      preencherHistorico(db, ['a', 'b', 'quebrada'], carregar),
    ).resolves.toEqual({tentadas: 3, registradas: 1, falhas: 1});
  });

  it('rejeita quando todas as semanas falham', async () => {
    await expect(preencherHistorico(db, ['x', 'y'], carregar)).rejects.toThrow(
      'Histórico: as 2 semanas falharam',
    );
    expect(db.prepare('SELECT COUNT(*) n FROM semanas').get().n).toBe(0);
  });

  it('não faz nada sem semanas anteriores para registrar', async () => {
    await expect(preencherHistorico(db, [], carregar)).resolves.toEqual({
      tentadas: 0,
      registradas: 0,
      falhas: 0,
    });
  });

  it('monta as últimas semanas por UF, com null na semana sem pesquisa', () => {
    registrarSemana(db, semana('2026-09-27', '2026-10-03', 6.5, 4.0));
    registrarSemana(db, semana('2026-10-04', '2026-10-10', 6.5, 4.1));
    const semCampinas = semana('2026-10-11', '2026-10-17', 6.5, 4.2);
    semCampinas.estados[0].municipios = [];
    registrarSemana(db, semCampinas);

    const {BR, SP, AP} = montarTendencias(db, 2);
    expect(BR.semanas).toEqual(['2026-10-04', '2026-10-11']);
    expect(BR.locais).toEqual({
      '': [
        [6.5, 4.1],
        [6.5, 4.2],
      ],
    });
    expect(SP.locais.Campinas[0][1]).toBeCloseTo(3.9);
    expect(SP.locais.Campinas[1]).toBeNull();
    expect(AP).toBeUndefined();
  });

  it('os arquivos que o app lê estão em dia com o histórico', () => {
    const real = abrirHistorico();
    const esperado = montarTendencias(real);
    real.close();
    for (const [uf, tendencia] of Object.entries(esperado)) {
      const arquivo = path.join(__dirname, `../../data/historico/${uf}.json`);
      expect(JSON.parse(fs.readFileSync(arquivo, 'utf8'))).toEqual(tendencia);
    }
  });
});
