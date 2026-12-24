import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {melhorPelaRegra} from '../lib/calculo';
import {formatarReais, nomeLegivel} from '../lib/precos';
import {Posto} from '../lib/postos';
import {EstadoPostos} from '../hooks/usePostos';
import {useCores} from '../theme';

type Props = {
  estado: EstadoPostos;
  postos: Posto[];
  onEscolher: (gasolina: number, etanol: number) => void;
};

const MENSAGENS: Partial<Record<EstadoPostos, string>> = {
  carregando: 'Buscando postos...',
  indisponivel: 'Lista de postos indisponível no momento.',
};

export default function ListaPostos({estado, postos, onEscolher}: Props) {
  const cores = useCores();
  if (estado === 'inativo') {
    return null;
  }
  const mensagem =
    MENSAGENS[estado] ??
    (postos.length ? null : 'A ANP não pesquisou postos nesta cidade.');

  const preco = (rotulo: string, valor: number, cor: string | null) => (
    <View style={[styles.preco, {backgroundColor: cores.fundo}]} key={rotulo}>
      <View style={[styles.marca, {backgroundColor: cor ?? cores.borda}]} />
      <Text style={[styles.rotulo, {color: cores.suave}]}>{rotulo}</Text>
      <Text
        style={[
          styles.valor,
          {color: cor ? cores.texto : cores.suave},
          !cor && styles.fraco,
        ]}>
        {formatarReais(valor)}
      </Text>
    </View>
  );

  return (
    <View>
      <Text
        accessibilityRole="header"
        style={[styles.titulo, {color: cores.texto}]}>
        Postos mais baratos
      </Text>
      {mensagem && (
        <Text style={[styles.detalhe, {color: cores.suave}]}>{mensagem}</Text>
      )}
      {postos.map((p, i) => {
        const melhor = melhorPelaRegra(p.gasolina, p.etanol);
        return (
          <Pressable
            accessibilityHint="Usa os preços deste posto na comparação"
            accessibilityRole="button"
            key={`${p.nome}-${p.endereco}`}
            onPress={() => onEscolher(p.gasolina, p.etanol)}
            style={[styles.item, {backgroundColor: cores.cartao}]}>
            <Text style={[styles.posicao, {color: cores.suave}]}>{i + 1}</Text>
            <View style={styles.corpo}>
              <Text style={[styles.nome, {color: cores.texto}]}>
                {nomeLegivel(p.nome)}
              </Text>
              <Text style={[styles.detalhe, {color: cores.suave}]}>
                {nomeLegivel(p.bandeira)} · {nomeLegivel(p.endereco)}
              </Text>
              <View style={styles.precos}>
                {preco(
                  'Gasolina',
                  p.gasolina,
                  melhor === 'gasolina' ? cores.gasolina : null,
                )}
                {preco(
                  'Etanol',
                  p.etanol,
                  melhor === 'etanol' ? cores.etanol : null,
                )}
              </View>
              <Text style={[styles.melhor, {color: cores[melhor]}]}>
                Compensa: {melhor}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  titulo: {fontSize: 18, fontWeight: '700', marginBottom: 8},
  item: {
    borderRadius: 16,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
    padding: 14,
  },
  posicao: {fontSize: 16, fontWeight: '700', minWidth: 18},
  corpo: {flex: 1, minWidth: 0},
  nome: {fontSize: 16, fontWeight: '600'},
  detalhe: {fontSize: 13, marginTop: 2},
  precos: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10},
  preco: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  marca: {borderRadius: 3, height: 8, width: 8},
  rotulo: {fontSize: 13},
  valor: {fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '700'},
  fraco: {fontWeight: '500'},
  melhor: {fontSize: 14, fontWeight: '600', marginTop: 8},
});
