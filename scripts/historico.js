// Histórico semanal de preços em SQLite (data/historico.sqlite).
// Usa node:sqlite, que exige Node 22.5+.
const fs = require('fs');
const path = require('path');

const ARQUIVO = path.join(__dirname, '..', 'data', 'historico.sqlite');
const PASTA_TENDENCIAS = path.join(__dirname, '..', 'data', 'historico');

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS semanas (
  inicio TEXT PRIMARY KEY,
  fim TEXT NOT NULL
);
-- uf e cidade vazios: média do Brasil; só cidade vazia: média do estado.
CREATE TABLE IF NOT EXISTS precos (
  inicio TEXT NOT NULL REFERENCES semanas (inicio),
  uf TEXT NOT NULL,
  cidade TEXT NOT NULL,
  gasolina REAL NOT NULL,
  etanol REAL NOT NULL,
  postos INTEGER,
  PRIMARY KEY (inicio, uf, cidade)
) WITHOUT ROWID;
-- Diferença para a semana anterior pesquisada do mesmo local.
CREATE VIEW IF NOT EXISTS variacao AS
SELECT inicio, uf, cidade, gasolina, etanol,
  ROUND(gasolina - LAG(gasolina) OVER semanal, 2) AS var_gasolina,
  ROUND(etanol - LAG(etanol) OVER semanal, 2) AS var_etanol,
  ROUND((gasolina / LAG(gasolina) OVER semanal - 1) * 100, 2) AS var_gasolina_pct,
  ROUND((etanol / LAG(etanol) OVER semanal - 1) * 100, 2) AS var_etanol_pct
FROM precos
WINDOW semanal AS (PARTITION BY uf, cidade ORDER BY inicio);
`;

function abrirHistorico(caminho = ARQUIVO) {
  const {DatabaseSync} = require('node:sqlite');
  const db = new DatabaseSync(caminho);
  db.exec(ESQUEMA);
  return db;
}

/** Linhas {uf, cidade, gasolina, etanol, postos} só com preço medido pela ANP. */
function linhasDaSemana(dados) {
  const linhas = [{uf: '', cidade: '', ...dados.brasil, postos: null}];
  for (const estado of dados.estados) {
    if (estado.base !== 'regiao') {
      linhas.push({
        uf: estado.uf,
        cidade: '',
        gasolina: estado.gasolina,
        etanol: estado.etanol,
        postos: null,
      });
    }
    for (const m of estado.municipios) {
      if (m.gasolina !== undefined) {
        linhas.push({
          uf: estado.uf,
          cidade: m.nome,
          gasolina: m.gasolina,
          etanol: m.etanol,
          postos: m.postos ?? null,
        });
      }
    }
  }
  return linhas;
}

/**
 * Grava a semana de `dados` (formato de data/precos.json).
 * Devolve false, sem alterar o arquivo, se a semana já estava registrada.
 */
function registrarSemana(db, dados) {
  const {inicio, fim} = dados.semana;
  if (db.prepare('SELECT 1 FROM semanas WHERE inicio = ?').get(inicio)) {
    return false;
  }
  const inserir = db.prepare('INSERT INTO precos VALUES (?, ?, ?, ?, ?, ?)');
  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO semanas VALUES (?, ?)').run(inicio, fim);
    for (const l of linhasDaSemana(dados)) {
      inserir.run(inicio, l.uf, l.cidade, l.gasolina, l.etanol, l.postos);
    }
    db.exec('COMMIT');
  } catch (erro) {
    db.exec('ROLLBACK');
    throw erro;
  }
  return true;
}

/**
 * Últimas `limite` semanas por UF, no formato de data/historico/<UF>.json:
 * {semanas: [inicio], locais: {cidade: [[gasolina, etanol] | null]}}.
 * A cidade vazia é a média do estado; a UF "BR" é a média do Brasil.
 */
function montarTendencias(db, limite = 12) {
  const semanas = db
    .prepare('SELECT inicio FROM semanas ORDER BY inicio DESC LIMIT ?')
    .all(limite)
    .map((s) => s.inicio)
    .reverse();
  const porUf = {};
  const linhas = db
    .prepare('SELECT * FROM precos WHERE inicio >= ? ORDER BY uf, cidade')
    .all(semanas[0] ?? '');
  for (const {inicio, uf, cidade, gasolina, etanol} of linhas) {
    const {locais} = (porUf[uf || 'BR'] ??= {semanas, locais: {}});
    locais[cidade] ??= semanas.map(() => null);
    locais[cidade][semanas.indexOf(inicio)] = [gasolina, etanol];
  }
  return porUf;
}

/** Grava um JSON por UF em `pasta`; o app lê esses arquivos. */
function gravarTendencias(db, pasta = PASTA_TENDENCIAS) {
  fs.mkdirSync(pasta, {recursive: true});
  for (const [uf, tendencia] of Object.entries(montarTendencias(db))) {
    fs.writeFileSync(
      path.join(pasta, `${uf}.json`),
      `${JSON.stringify(tendencia)}\n`,
    );
  }
}

/**
 * Registra no histórico as semanas de `links` que ainda não estão lá.
 * `carregar(link)` devolve os dados da semana. Uma semana isolada que falha
 * é ignorada, mas se todas falharem rejeita: senão o job diário ficaria verde
 * com o histórico parado (ex.: a ANP mudou o layout da planilha).
 */
async function preencherHistorico(db, links, carregar) {
  const resumo = {tentadas: links.length, registradas: 0, falhas: 0};
  for (const link of links) {
    try {
      const dados = await carregar(link);
      if (registrarSemana(db, dados)) {
        resumo.registradas++;
        console.log(`Histórico: semana ${dados.semana.inicio} registrada.`);
      }
    } catch (erro) {
      resumo.falhas++;
      console.warn(`Histórico: ${link} ignorado (${erro.message}).`);
    }
  }
  if (resumo.falhas > 0 && resumo.falhas === resumo.tentadas) {
    throw new Error(`Histórico: as ${resumo.tentadas} semanas falharam.`);
  }
  return resumo;
}

module.exports = {
  ARQUIVO,
  abrirHistorico,
  preencherHistorico,
  registrarSemana,
  linhasDaSemana,
  montarTendencias,
  gravarTendencias,
};
