import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {TextInput} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import Seletor from '../components/Seletor';
import dados from '../../data/precos.json';
import {precoParaTexto} from '../lib/precos';

const SP = dados.estados.find((e) => e.uf === 'SP')!;
const CIDADE = SP.municipios.find((m) => m.nome === 'Campinas')!;

const abrir = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<App />);
  });
  return {
    campo: (rotulo: string) =>
      tree.root
        .findAllByType(TextInput)
        .find((i) => i.props.accessibilityLabel === rotulo)!.props,
    seletor: (i: number) => tree.root.findAllByType(Seletor)[i].props,
    fechar: () => act(() => tree.unmount()),
  };
};

describe('App (o que fica guardado)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    global.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as any;
  });

  it('reabre na cidade e com o consumo da última vez', async () => {
    const antes = await abrir();
    await act(async () => antes.seletor(0).onChange('SP'));
    await act(async () => antes.seletor(1).onChange('Campinas'));
    await act(async () => antes.campo('Gasolina (km/l)').onChangeText('12,5'));
    await act(async () => antes.campo('Etanol (km/l)').onChangeText('8,9'));
    antes.fechar();

    const depois = await abrir();
    expect(depois.seletor(0).valor).toBe('SP');
    expect(depois.seletor(1).valor).toBe('Campinas');
    expect(depois.campo('Gasolina (R$/L)').value).toBe(
      precoParaTexto(CIDADE.gasolina!),
    );
    expect(depois.campo('Gasolina (km/l)').value).toBe('12,5');
    expect(depois.campo('Etanol (km/l)').value).toBe('8,9');
    depois.fechar();
  });

  it('voltar para o Brasil e apagar o consumo limpa o que estava guardado', async () => {
    const app = await abrir();
    await act(async () => app.seletor(0).onChange('SP'));
    await act(async () => app.campo('Etanol (km/l)').onChangeText('9'));
    expect(await AsyncStorage.getAllKeys()).toHaveLength(2);
    await act(async () => app.seletor(0).onChange('BR'));
    await act(async () => app.campo('Etanol (km/l)').onChangeText(''));
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
    app.fechar();
  });

  it.each([
    ['JSON quebrado', '{"uf":'],
    ['formato antigo', '{"estado":"SP"}'],
    ['estado que não existe', '{"uf":"XX","cidade":null}'],
  ])('abre com a média do Brasil se houver %s', async (_, conteudo) => {
    await AsyncStorage.setItem('etanol-gasolina:local', conteudo);
    const app = await abrir();
    expect(app.seletor(0).valor).toBe('BR');
    expect(app.campo('Gasolina (R$/L)').value).toBe(
      precoParaTexto(dados.brasil.gasolina),
    );
    app.fechar();
  });
});
