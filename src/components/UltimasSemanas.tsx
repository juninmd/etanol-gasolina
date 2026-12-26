import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import Seletor from './Seletor';
import Tendencia from './Tendencia';
import useLocalPrecos, {BRASIL} from '../hooks/useLocalPrecos';
import useTendencia from '../hooks/useTendencia';
import {useCores} from '../theme';

/** Aba com o preço da ANP semana a semana no estado ou na cidade. */
export default function UltimasSemanas() {
  const cores = useCores();
  const esquema = useColorScheme();
  const local = useLocalPrecos();
  const {estado, uf, cidade} = local;
  const busca = useTendencia(estado, cidade);
  const nota = [styles.nota, {color: cores.suave}];

  return (
    <SafeAreaView
      style={[
        styles.tela,
        {
          backgroundColor: cores.fundo,
          paddingTop: RNStatusBar.currentHeight ?? 0,
        },
      ]}>
      <StatusBar style={esquema === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text
          accessibilityRole="header"
          style={[styles.titulo, {color: cores.texto}]}>
          Últimas semanas
        </Text>
        <Text style={[styles.subtitulo, {color: cores.suave}]}>
          O etanol está ganhando ou perdendo vantagem onde você abastece?
        </Text>
        <View style={styles.local}>
          <Seletor
            onChange={local.escolherEstado}
            opcoes={local.opcoesEstado}
            placeholder="Brasil (média nacional)"
            rotulo="Estado"
            valor={uf ?? BRASIL}
          />
          <Seletor
            desabilitado={!estado}
            onChange={local.escolherCidade}
            opcoes={local.opcoesCidade}
            placeholder={estado ? 'Média do estado' : 'Escolha um estado'}
            rotulo="Cidade"
            valor={cidade}
          />
        </View>
        <View style={styles.resultado}>
          {busca.situacao === 'carregando' && (
            <Text style={nota}>Carregando o histórico da ANP...</Text>
          )}
          {busca.situacao === 'indisponivel' && (
            <Text style={[styles.aviso, {color: cores.alerta}]}>
              Não deu para carregar o histórico. Ele precisa de internet.
            </Text>
          )}
          {busca.situacao === 'pronto' && (
            <>
              {busca.aviso && (
                <Text style={[styles.aviso, {color: cores.alerta}]}>
                  {busca.aviso}
                </Text>
              )}
              <Tendencia local={busca.local} tendencia={busca.tendencia} />
              <Text style={nota}>
                Preços médios de revenda da ANP. A comparação usa a regra dos
                70%.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {flex: 1},
  conteudo: {
    alignSelf: 'center',
    maxWidth: 720,
    padding: 16,
    paddingBottom: 32,
    width: '100%',
  },
  titulo: {fontSize: 26, fontWeight: '800', marginBottom: 4},
  subtitulo: {fontSize: 15, marginBottom: 18},
  local: {gap: 8},
  resultado: {gap: 12, marginTop: 8},
  aviso: {fontSize: 14, fontWeight: '600'},
  nota: {fontSize: 13, lineHeight: 19},
});
