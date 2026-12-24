import React, {ComponentType, useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import App from './App';
import TetoEtanol from './components/TetoEtanol';
import UltimasSemanas from './components/UltimasSemanas';
import {useCores} from './theme';

type Aba = 'calculadora' | 'semanas' | 'teto';

const ABAS: {id: Aba; rotulo: string; hash: string; Tela: ComponentType}[] = [
  {id: 'calculadora', rotulo: 'Calculadora', hash: '#calculadora', Tela: App},
  {
    id: 'semanas',
    rotulo: 'Últimas semanas',
    hash: '#ultimas-semanas',
    Tela: UltimasSemanas,
  },
  {
    id: 'teto',
    rotulo: 'Teto do etanol',
    hash: '#teto-do-etanol',
    Tela: TetoEtanol,
  },
];

const abaInicial = (): Aba => {
  const hash = Platform.OS === 'web' ? globalThis.location?.hash : undefined;
  return ABAS.find((a) => a.hash === hash)?.id ?? 'calculadora';
};

export default function Raiz() {
  const cores = useCores();
  const [aba, setAba] = useState<Aba>(abaInicial);
  // Cada aba monta na primeira visita e continua montada, para não perder o que foi digitado.
  const [visitadas, setVisitadas] = useState<Aba[]>(['calculadora', aba]);

  const selecionar = (destino: Aba, hash: string) => {
    setAba(destino);
    setVisitadas((v) => (v.includes(destino) ? v : [...v, destino]));
    if (Platform.OS === 'web' && globalThis.history?.replaceState) {
      globalThis.history.replaceState(null, '', hash);
    }
  };

  return (
    <View style={[styles.raiz, {backgroundColor: cores.fundo}]}>
      {ABAS.filter(({id}) => visitadas.includes(id)).map(({id, Tela}) => (
        <View key={id} style={[styles.painel, aba !== id && styles.oculto]}>
          <Tela />
        </View>
      ))}
      <View
        style={[
          styles.barra,
          {backgroundColor: cores.cartao, borderTopColor: cores.borda},
        ]}>
        {ABAS.map(({id, rotulo, hash}) => {
          const ativa = aba === id;
          return (
            <Pressable
              accessibilityLabel={rotulo}
              accessibilityRole="tab"
              accessibilityState={{selected: ativa}}
              key={id}
              onPress={() => selecionar(id, hash)}
              style={styles.aba}>
              <Text
                style={[
                  styles.abaTexto,
                  {color: ativa ? cores.destaque : cores.suave},
                ]}>
                {rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: {flex: 1},
  painel: {flex: 1},
  oculto: {display: 'none'},
  barra: {
    flexDirection: 'row',
    borderTopWidth: 1,
    minHeight: 56,
  },
  aba: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  abaTexto: {fontSize: 14, fontWeight: '700', textAlign: 'center'},
});
