import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatarPct, formatarReais} from '../lib/precos';
import {folga, resumirTendencia, Tendencia as Dados} from '../lib/tendencia';
import {useCores} from '../theme';

const ALTURA = 112;
/** Espaço do lado sem barra, para o rótulo da linha dos 70%. */
const MINIMO = 18;

const dia = (iso: string) => iso.slice(5).split('-').reverse().join('/');

type Props = {tendencia: Dados; local: string};

/** Folga do etanol semana a semana: para cima ele compensa, para baixo não. */
export default function Tendencia({tendencia, local}: Props) {
  const cores = useCores();
  const {semanas} = tendencia;
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const atual =
    semanas.find((s) => s.inicio === escolhida) ?? semanas[semanas.length - 1];

  const folgas = semanas.map((s) => folga(s.razao));
  const maior = Math.max(0, ...folgas);
  const menor = Math.min(0, ...folgas);
  // Uma escala só para os dois lados: a altura das barras é comparável.
  const acima = maior > 0;
  const abaixo = menor < 0;
  const util = ALTURA - (acima ? 0 : MINIMO) - (abaixo ? 0 : MINIMO);
  const porPonto = util / Math.max(1, maior - menor);
  const topo = acima ? maior * porPonto : MINIMO;

  const suave = {color: cores.suave};
  return (
    <View style={[styles.cartao, {backgroundColor: cores.cartao}]}>
      <Text
        accessibilityRole="header"
        style={[styles.titulo, {color: cores.texto}]}>
        Últimas {semanas.length} semanas: {local}
      </Text>
      <Text style={[styles.resumo, {color: cores.texto}]}>
        {resumirTendencia(tendencia)}
      </Text>
      <View style={styles.grafico}>
        {semanas.map((s, i) => {
          const altura = Math.max(2, Math.abs(folgas[i]) * porPonto);
          const cima = folgas[i] >= 0;
          const ativa = s.inicio === atual.inicio;
          return (
            <Pressable
              accessibilityLabel={`Semana de ${dia(s.inicio)}: etanol a ${formatarPct(
                s.razao,
              )} do preço da gasolina, compensa ${s.melhor}`}
              accessibilityRole="button"
              accessibilityState={{selected: ativa}}
              key={s.inicio}
              onHoverIn={() => setEscolhida(s.inicio)}
              onPress={() => setEscolhida(s.inicio)}
              style={styles.coluna}>
              <View
                style={[
                  styles.barra,
                  !ativa && styles.apagada,
                  cima ? styles.paraCima : styles.paraBaixo,
                  {
                    backgroundColor: cima ? cores.etanol : cores.gasolina,
                    height: altura,
                    top: cima ? topo - altura : topo,
                  },
                ]}
              />
            </Pressable>
          );
        })}
        <View
          pointerEvents="none"
          style={[styles.linha, {borderColor: cores.suave, top: topo}]}
        />
      </View>
      <View style={styles.eixo}>
        <Text style={[styles.legenda, suave]}>{dia(semanas[0].inicio)}</Text>
        <Text style={[styles.legenda, suave]}>
          {acima && abaixo
            ? 'acima da linha, etanol compensa'
            : acima
              ? 'linha: 70%, onde vira gasolina'
              : 'linha: 70%, onde vira etanol'}
        </Text>
        <Text style={[styles.legenda, suave]}>
          {dia(semanas[semanas.length - 1].inicio)}
        </Text>
      </View>
      <Text
        accessibilityLiveRegion="polite"
        style={[styles.detalhe, {color: cores.texto}]}>
        {`Semana de ${dia(atual.inicio)}: gasolina ${formatarReais(
          atual.gasolina,
        )} · etanol ${formatarReais(atual.etanol)} (${formatarPct(
          atual.razao,
        )})`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {borderRadius: 16, padding: 14},
  titulo: {fontSize: 18, fontWeight: '700'},
  resumo: {fontSize: 15, lineHeight: 21, marginTop: 4},
  grafico: {flexDirection: 'row', height: ALTURA, marginTop: 14},
  coluna: {alignItems: 'center', flex: 1, height: ALTURA},
  barra: {maxWidth: 20, position: 'absolute', width: '70%'},
  apagada: {opacity: 0.45},
  paraCima: {borderTopLeftRadius: 4, borderTopRightRadius: 4},
  paraBaixo: {borderBottomLeftRadius: 4, borderBottomRightRadius: 4},
  linha: {
    borderStyle: 'dashed',
    borderTopWidth: 1.5,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  eixo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  legenda: {fontSize: 13},
  detalhe: {fontSize: 14, fontWeight: '600', marginTop: 10},
});
