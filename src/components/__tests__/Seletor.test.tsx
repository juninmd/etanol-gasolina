import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable, Text, TextInput} from 'react-native';
import Seletor from '../Seletor';

// RN 0.88: Pressable é exportado como memo(função) e o renderer expõe a função interna.
const PressableTipo = (Pressable as unknown as {type: React.ElementType}).type;

const opcoes = [
  {valor: 'SP', rotulo: 'São Paulo (SP)'},
  {valor: 'MG', rotulo: 'Minas Gerais (MG)'},
];

describe('Seletor (acessibilidade)', () => {
  it('rotula a busca e marca a opção atual como selecionada', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Seletor
          onChange={() => {}}
          opcoes={opcoes}
          placeholder="Escolha"
          rotulo="Estado"
          valor="MG"
        />,
      );
    });
    act(() => {
      tree.root.findAllByType(PressableTipo)[0].props.onPress();
    });
    expect(tree.root.findByType(TextInput).props.accessibilityLabel).toBe(
      'Buscar estado',
    );
    const itens = tree.root
      .findAllByType(PressableTipo)
      .filter((p) => p.props.accessibilityState?.selected !== undefined);
    expect(itens.map((p) => p.props.accessibilityState.selected)).toEqual([
      false,
      true,
    ]);
    act(() => tree.unmount());
  });

  it('busca ignora acento, hífen, apóstrofo e espaços extras', () => {
    const cidades = [
      {valor: 'sao-joao-del-rei', rotulo: 'São João del-Rei'},
      {valor: 'santa-barbara-doeste', rotulo: "Santa Bárbara d'Oeste"},
      {valor: 'franca', rotulo: 'Franca'},
    ];
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Seletor
          onChange={() => {}}
          opcoes={cidades}
          placeholder="Escolha"
          rotulo="Cidade"
          valor="franca"
        />,
      );
    });
    act(() => {
      tree.root.findAllByType(PressableTipo)[0].props.onPress();
    });
    const buscar = (texto: string) => {
      act(() => {
        tree.root.findByType(TextInput).props.onChangeText(texto);
      });
      return tree.root
        .findAllByType(Text)
        .map((t) => t.props.children)
        .filter((c) => cidades.some((o) => o.rotulo === c));
    };
    expect(buscar('sao joao del rei ')).toEqual(['São João del-Rei']);
    expect(buscar('santa barbara d oeste')).toEqual(["Santa Bárbara d'Oeste"]);
    expect(buscar('franca ')).toEqual(['Franca']);
    act(() => tree.unmount());
  });
});
