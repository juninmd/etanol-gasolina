import React from 'react';
import renderer, {act} from 'react-test-renderer';
import usePostos, {EstadoPostos} from '../usePostos';
import type {Posto} from '../../lib/postos';
import {carregarPostos} from '../../services/postos.service';

jest.mock('../../services/postos.service', () => ({
  carregarPostos: jest.fn(),
}));

const buscar = carregarPostos as jest.MockedFunction<typeof carregarPostos>;

const posto = (municipio: string): Posto => ({
  nome: 'POSTO A',
  bandeira: 'BRANCA',
  endereco: 'RUA A, 10 - CENTRO',
  municipio,
  gasolina: 6.4,
  etanol: 3.9,
  coleta: '2026-10-20',
});

type Estado = {estado: EstadoPostos; postos: Posto[]};

function Harness({
  cidade,
  onEstado,
}: {
  cidade: string;
  onEstado: (e: Estado) => void;
}) {
  onEstado(usePostos('SP', cidade));
  return null;
}

describe('usePostos', () => {
  beforeEach(() => {
    buscar.mockReset();
  });

  it('limpa os postos da cidade anterior ao começar a carregar a nova', async () => {
    let resolver!: (lista: any) => void;
    buscar.mockReturnValueOnce(
      new Promise((resolve) => {
        resolver = resolve;
      }),
    );
    let atual: Estado = {estado: 'inativo', postos: []};
    const onEstado = (e: Estado) => {
      atual = e;
    };
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness cidade="CAMPINAS" onEstado={onEstado} />);
    });
    await act(async () => {
      resolver({
        semana: {inicio: '2026-10-11', fim: '2026-10-17'},
        postos: [posto('CAMPINAS')],
      });
    });
    expect(atual.postos.map((p) => p.municipio)).toEqual(['CAMPINAS']);

    buscar.mockReturnValueOnce(new Promise(() => {}));
    act(() => {
      tree.update(<Harness cidade="SOROCABA" onEstado={onEstado} />);
    });

    expect(atual.estado).toBe('carregando');
    expect(atual.postos).toEqual([]);
    act(() => tree.unmount());
  });
});
