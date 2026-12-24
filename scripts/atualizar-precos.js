// Baixa o resumo semanal mais recente da ANP e grava data/precos.json, os
// postos por UF, a semana no histórico SQLite (data/historico.sqlite) e as
// últimas semanas por UF para o app (data/historico/).
// Uso: node scripts/atualizar-precos.js [--semanas N]
//   --semanas N: também registra no histórico as N semanas mais recentes.
const fs = require('fs');
const path = require('path');
const {lerXlsx} = require('./xlsx');
const {montarDados} = require('./anp');
const {montarPostos} = require('./postos');
const {
  abrirHistorico,
  gravarTendencias,
  preencherHistorico,
  registrarSemana,
} = require('./historico');
const MUNICIPIOS = require('../data/municipios.json').municipios;

const PAGINA =
  'https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas';
const DADOS = path.join(__dirname, '..', 'data');
const DESTINO = path.join(DADOS, 'precos.json');
const PASTA_POSTOS = path.join(DADOS, 'postos');

async function baixar(url, tipo) {
  const resposta = await fetch(url, {
    headers: {'User-Agent': 'etanol-gasolina'},
  });
  if (!resposta.ok) {
    throw new Error(`Falha ao baixar ${url}: HTTP ${resposta.status}`);
  }
  return tipo === 'texto'
    ? resposta.text()
    : Buffer.from(await resposta.arrayBuffer());
}

const linksDe = (html, nome) =>
  [
    ...html.matchAll(
      new RegExp(`href="(https:[^"]*${nome}[^"]*\\.xlsx)"`, 'g'),
    ),
  ].map((m) => m[1]);

const carregarSemana = async (link) =>
  montarDados(lerXlsx(await baixar(link)), link, MUNICIPIOS);

/** Mostra o resumo do histórico no log e, no GitHub Actions, no run. */
function relatarHistorico({tentadas, registradas, falhas}) {
  const texto = `Histórico: ${registradas} de ${tentadas} semanas anteriores registradas, ${falhas} falharam.`;
  console.log(texto);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${texto}\n`);
  }
}

async function main() {
  const indice = process.argv.indexOf('--semanas');
  const semanas = indice > 0 ? Number(process.argv[indice + 1]) || 1 : 1;
  const html = await baixar(PAGINA, 'texto');
  const resumos = linksDe(html, 'resumo_semanal_lpc');
  const [resumo] = resumos;
  const [revendas] = linksDe(html, 'revendas_lpc');
  if (!resumo || !revendas) {
    throw new Error('Planilhas semanais não encontradas na página da ANP');
  }
  const dados = await carregarSemana(resumo);
  fs.mkdirSync(PASTA_POSTOS, {recursive: true});
  fs.writeFileSync(DESTINO, `${JSON.stringify(dados)}\n`);

  const {semana, porUf} = montarPostos(
    lerXlsx(await baixar(revendas))['POSTOS REVENDEDORES'],
  );
  for (const [uf, postos] of Object.entries(porUf)) {
    fs.writeFileSync(
      path.join(PASTA_POSTOS, `${uf}.json`),
      `${JSON.stringify({semana, postos})}\n`,
    );
  }
  const db = abrirHistorico();
  try {
    registrarSemana(db, dados);
    // A semana atual já foi registrada acima; só faltam as anteriores.
    const anteriores = resumos.slice(1, semanas);
    if (anteriores.length) {
      relatarHistorico(
        await preencherHistorico(db, anteriores, carregarSemana),
      );
    }
    gravarTendencias(db);
  } finally {
    db.close();
  }
  console.log(
    `Médias de ${dados.semana.inicio} a ${dados.semana.fim} e ` +
      `${Object.values(porUf).flat().length} postos em ${
        Object.keys(porUf).length
      } UFs.`,
  );
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
