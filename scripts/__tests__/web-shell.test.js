const fs = require('fs');
const path = require('path');

const publico = path.join(__dirname, '../../public');
const html = fs.readFileSync(path.join(publico, 'index.html'), 'utf8');

const tamanhoPng = (arquivo) => {
  const bytes = fs.readFileSync(path.join(publico, arquivo));
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
};

describe('página web', () => {
  it('se apresenta em português e com o nome do app', () => {
    expect(html).toContain('<html lang="pt-BR">');
    expect(html).toMatch(/<title>Etanol ou gasolina\?/);
  });

  it('só aponta para arquivos que existem em public/', () => {
    const locais = [...html.matchAll(/href="\.\/([^"]+)"/g)].map((m) => m[1]);
    expect(locais).toHaveLength(3);
    locais.forEach((arquivo) =>
      expect(fs.existsSync(path.join(publico, arquivo))).toBe(true),
    );
    expect(tamanhoPng('og.png')).toBe('1200x630');
  });

  it('tem manifesto instalável, com ícones no tamanho declarado', () => {
    const {icons, start_url: inicio} = JSON.parse(
      fs.readFileSync(path.join(publico, 'manifest.webmanifest'), 'utf8'),
    );
    expect(inicio).toBe('.');
    const pngs = icons.filter((i) => i.type === 'image/png');
    expect(pngs.map((i) => i.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    );
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
    pngs.forEach((i) => expect(tamanhoPng(i.src)).toBe(i.sizes));
  });
});
