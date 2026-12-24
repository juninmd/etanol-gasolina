import React, {useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import App from './App';
import TetoEtanol from './components/TetoEtanol';
import {useCores} from './theme';

type Aba = 'calculadora' | 'teto';

const HASH_TETO = '#teto-do-etanol';

const abaInicial = (): Aba =>
  Platform.OS === 'web' && globalThis.location?.hash === HASH_TETO
    ? 'teto'
    : 'calculadora';

const ABAS: {id: Aba; rotulo: string}[] = [
  {id: 'calculadora', rotulo: 'Calculadora'},
  {id: 'teto', rotulo: 'Teto do etanol'},
];

export default function Raiz() {
  const cores = useCores();
  const [aba, setAba] = useState<Aba>(abaInicial);
  const [tetoMontado, setTetoMontado] = useState(aba === 'teto');

  const selecionar = (destino: Aba) => {
    setAba(destino);
    if (destino === 'teto') {
      setTetoMontado(true);
    }
    if (Platform.OS === 'web' && globalThis.history?.replaceState) {
      globalThis.history.replaceState(
        null,
        '',
        destino === 'teto' ? HASH_TETO : '#calculadora',
      );
    }
  };

  return (
    <View style={[styles.raiz, {backgroundColor: cores.fundo}]}>
      <View style={[styles.painel, aba !== 'calculadora' && styles.oculto]}>
        <App />
      </View>
      {tetoMontado && (
        <View style={[styles.painel, aba !== 'teto' && styles.oculto]}>
          <TetoEtanol />
        </View>
      )}
      <View
        style={[
          styles.barra,
          {backgroundColor: cores.cartao, borderTopColor: cores.borda},
        ]}>
        {ABAS.map(({id, rotulo}) => {
          const ativa = aba === id;
          return (
            <Pressable
              accessibilityLabel={rotulo}
              accessibilityRole="tab"
              accessibilityState={{selected: ativa}}
              key={id}
              onPress={() => selecionar(id)}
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
  abaTexto: {fontSize: 15, fontWeight: '700'},
});
