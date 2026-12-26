import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import CampoNumero from './components/CampoNumero';
import ListaPostos from './components/ListaPostos';
import ResultadoCard from './components/ResultadoCard';
import Seletor from './components/Seletor';
import {compararCombustiveis, lerNumero} from './lib/calculo';
import {formatarSemana} from './lib/precos';
import useConsumo from './hooks/useConsumo';
import useLocalPrecos, {BRASIL} from './hooks/useLocalPrecos';
import usePostos from './hooks/usePostos';
import {Carregamento} from './services/precos.service';
import {useCores} from './theme';

const descreverFonte = (dados: Carregamento | null) => {
  if (!dados) {
    return 'Carregando preços da ANP...';
  }
  const semana = formatarSemana(dados.precos.semana);
  const aviso =
    dados.origem === 'embutido' ? ' (sem conexão, dados salvos no app)' : '';
  return `Preços médios de revenda da ANP, semana de ${semana}${aviso}.`;
};

export default function App() {
  const cores = useCores();
  const esquema = useColorScheme();
  const largo = useWindowDimensions().width >= 900;
  const local = useLocalPrecos();
  const {dados, estado, uf, cidade, gasolina, etanol} = local;
  const postos = usePostos(uf, cidade);
  const {kmGasolina, kmEtanol, setKmGasolina, setKmEtanol} = useConsumo();

  const resultado = compararCombustiveis({
    precoGasolina: lerNumero(gasolina),
    precoEtanol: lerNumero(etanol),
    consumoGasolina: lerNumero(kmGasolina),
    consumoEtanol: lerNumero(kmEtanol),
  });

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
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled">
        <Text
          accessibilityRole="header"
          style={[styles.titulo, {color: cores.texto}]}>
          Etanol ou gasolina?
        </Text>
        <View style={largo ? styles.colunas : null}>
          <View style={[styles.coluna, largo && styles.metade]}>
            <ResultadoCard resultado={resultado} />

            <View style={styles.linha}>
              <CampoNumero
                grande
                marca={cores.gasolina}
                onChange={local.setGasolina}
                rotulo="Gasolina (R$/L)"
                valor={gasolina}
              />
              <CampoNumero
                grande
                marca={cores.etanol}
                onChange={local.setEtanol}
                rotulo="Etanol (R$/L)"
                valor={etanol}
              />
            </View>
            <View style={styles.linha}>
              <Seletor
                onChange={local.escolherEstado}
                opcoes={local.opcoesEstado}
                placeholder="Brasil (média)"
                rotulo="Estado"
                valor={uf ?? BRASIL}
              />
              <Seletor
                desabilitado={!estado}
                onChange={local.escolherCidade}
                opcoes={local.opcoesCidade}
                placeholder={estado ? 'Média do estado' : 'Média geral'}
                rotulo="Cidade"
                valor={cidade}
              />
            </View>
            {local.aviso && (
              <Text style={[styles.aviso, {color: cores.alerta}]}>
                {local.aviso}
              </Text>
            )}
            <View style={styles.linha}>
              <CampoNumero
                onChange={setKmGasolina}
                placeholder="opcional"
                rotulo="Gasolina (km/l)"
                valor={kmGasolina}
              />
              <CampoNumero
                onChange={setKmEtanol}
                placeholder="opcional"
                rotulo="Etanol (km/l)"
                valor={kmEtanol}
              />
            </View>
          </View>

          <View style={[styles.coluna, largo ? styles.metade : styles.abaixo]}>
            <ListaPostos
              estado={postos.estado}
              onEscolher={local.preencher}
              postos={postos.postos}
            />
            <Text style={nota}>{descreverFonte(dados)}</Text>
            <Text style={nota}>
              Os preços variam de posto para posto: ajuste os campos com o valor
              da bomba.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {flex: 1},
  conteudo: {
    alignSelf: 'center',
    maxWidth: 1040,
    padding: 16,
    width: '100%',
  },
  titulo: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  colunas: {alignItems: 'flex-start', flexDirection: 'row', gap: 32},
  coluna: {gap: 16},
  metade: {flex: 1, minWidth: 0},
  abaixo: {marginTop: 24},
  linha: {flexDirection: 'row', gap: 12},
  aviso: {fontSize: 14, fontWeight: '600'},
  nota: {fontSize: 13, lineHeight: 19},
});
