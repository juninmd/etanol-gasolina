import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {formatarPct} from '../lib/precos';
import {useCores} from '../theme';

/** A faixa cobre as razões que aparecem na bomba; fora dela o ponteiro para na ponta. */
const MIN = 0.5;
const MAX = 0.9;

/** 0 = gasolina com folga, 100 = etanol com folga: quanto menor a razão, mais à direita. */
export const posicaoPct = (razao: number) =>
  Math.min(1, Math.max(0, (MAX - razao) / (MAX - MIN))) * 100;

type Props = {razao: number; limite: number};

/** Onde o preço do etanol está em relação ao ponto em que ele deixa de compensar. */
export default function Medidor({razao, limite}: Props) {
  const cores = useCores();
  const corte = posicaoPct(limite);
  const legenda = [styles.legenda, {color: cores.suave}];
  return (
    <View
      accessible
      accessibilityLabel={`O etanol está a ${formatarPct(
        razao,
      )} do preço da gasolina e compensa até ${formatarPct(limite)}.`}>
      <View style={styles.area}>
        <View style={styles.faixa}>
          <View style={{width: `${corte}%`, backgroundColor: cores.gasolina}} />
          <View style={[styles.resto, {backgroundColor: cores.etanol}]} />
        </View>
        <View
          style={[
            styles.ponteiro,
            {
              backgroundColor: cores.texto,
              borderColor: cores.cartao,
              left: `${posicaoPct(razao)}%`,
            },
          ]}
        />
      </View>
      <View style={styles.legendas}>
        <Text style={legenda}>Gasolina</Text>
        <Text
          style={[
            legenda,
            styles.corte,
            {left: `${Math.min(64, Math.max(36, corte))}%`},
          ]}>
          vira em {formatarPct(limite)}
        </Text>
        <Text style={legenda}>Etanol</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {height: 28, justifyContent: 'center', marginHorizontal: 6},
  faixa: {
    borderRadius: 6,
    flexDirection: 'row',
    gap: 3,
    height: 12,
    overflow: 'hidden',
  },
  resto: {flex: 1},
  ponteiro: {
    borderRadius: 7,
    borderWidth: 3,
    height: 28,
    marginLeft: -7,
    position: 'absolute',
    width: 14,
  },
  legendas: {flexDirection: 'row', justifyContent: 'space-between'},
  legenda: {fontSize: 13, fontWeight: '600'},
  corte: {
    marginLeft: -60,
    position: 'absolute',
    textAlign: 'center',
    width: 120,
  },
});
