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
import useTetoEtanol from '../hooks/useTetoEtanol';
import {formatarReais} from '../lib/precos';
import {TetoLocal} from '../lib/teto';
import {useCores} from '../theme';

const pct = (n: number) => `${Math.abs(n).toFixed(1).replace('.', ',')}%`;

const situacao = (local: TetoLocal) =>
  local.compensa
    ? `Folga de ${formatarReais(Math.abs(local.folga))}/L (${pct(
        local.economiaPct,
      )})`
    : `${formatarReais(Math.abs(local.folga))}/L acima do teto`;

export default function TetoEtanol() {
  const cores = useCores();
  const esquema = useColorScheme();
  const analise = useTetoEtanol();
  const corNota = {color: cores.suave};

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
          Teto do etanol
        </Text>
        <Text style={[styles.subtitulo, corNota]}>
          Quanto o etanol pode custar para ainda compensar nesta semana: até
          70% do preço da gasolina.
        </Text>

        {!analise ? (
          <Text style={[styles.carregando, corNota]}>
            Carregando preços da ANP...
          </Text>
        ) : (
          <>
            <View
              style={[
                styles.resumo,
                {backgroundColor: cores.cartao, borderColor: cores.borda},
              ]}>
              <Text style={[styles.resumoTitulo, {color: cores.texto}]}>
                Etanol compensa em {analise.compensam} de {analise.total}{' '}
                estados
              </Text>
              <Text style={[styles.resumoLinha, corNota]}>
                Média nacional: gasolina{' '}
                {formatarReais(analise.nacionais.gasolina)} · teto{' '}
                {formatarReais(analise.nacionais.teto)} · etanol{' '}
                {formatarReais(analise.nacionais.etanol)}
              </Text>
            </View>

            {analise.estados.map((estado) => (
              <View
                key={estado.uf}
                style={[
                  styles.item,
                  {backgroundColor: cores.cartao, borderColor: cores.borda},
                ]}>
                <View style={styles.linhaTopo}>
                  <Text style={[styles.estado, {color: cores.texto}]}>
                    {estado.uf} · {estado.nome}
                  </Text>
                  <View
                    style={[
                      styles.selo,
                      estado.compensa
                        ? {
                            backgroundColor: cores.destaque,
                            borderColor: cores.destaque,
                          }
                        : {borderColor: cores.alerta},
                    ]}>
                    <Text
                      style={[
                        styles.seloTexto,
                        {
                          color: estado.compensa
                            ? cores.destaqueTexto
                            : cores.alerta,
                        },
                      ]}>
                      {estado.compensa ? 'Compensa' : 'Acima do teto'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.detalhe, corNota]}>
                  Gasolina {formatarReais(estado.gasolina)} · Etanol{' '}
                  {formatarReais(estado.etanol)} · Teto{' '}
                  {formatarReais(estado.teto)}
                </Text>
                <Text
                  style={[
                    styles.situacao,
                    {
                      color: estado.compensa ? cores.destaque : cores.alerta,
                    },
                  ]}>
                  {situacao(estado)}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {flex: 1},
  conteudo: {padding: 16, paddingBottom: 32},
  titulo: {fontSize: 26, fontWeight: '800', marginBottom: 4},
  subtitulo: {fontSize: 15, marginBottom: 18},
  carregando: {fontSize: 16},
  resumo: {borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 16},
  resumoTitulo: {fontSize: 18, fontWeight: '700'},
  resumoLinha: {fontSize: 14, marginTop: 4},
  item: {borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 8},
  linhaTopo: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  estado: {flex: 1, fontSize: 16, fontWeight: '700', marginRight: 8},
  selo: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  seloTexto: {fontSize: 12, fontWeight: '700'},
  detalhe: {fontSize: 13, marginTop: 6},
  situacao: {fontSize: 14, fontWeight: '600', marginTop: 4},
});
