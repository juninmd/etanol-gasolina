import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Resultado} from '../lib/calculo';
import {formatarPct, formatarReais} from '../lib/precos';
import {useCores} from '../theme';
import Medidor from './Medidor';

export default function ResultadoCard({
  resultado,
}: {
  resultado: Resultado | null;
}) {
  const cores = useCores();
  if (!resultado) {
    return (
      <View style={[styles.cartao, {backgroundColor: cores.cartao}]}>
        <Text style={[styles.aviso, {color: cores.suave}]}>
          Informe os preços da gasolina e do etanol para comparar.
        </Text>
      </View>
    );
  }
  const {custoKmEtanol, custoKmGasolina, limite, razao} = resultado;
  // Below 0.05% the saving prints as "0,0%": recommending one fuel then is noise.
  const empate = resultado.economiaPct < 0.05;
  const [fundo, tinta] = empate
    ? [cores.texto, cores.fundo]
    : resultado.melhor === 'etanol'
      ? [cores.etanol, cores.etanolTexto]
      : [cores.gasolina, cores.gasolinaTexto];
  const cor = {color: tinta};
  const detalhe = [styles.detalhe, {color: cores.texto}];
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.cartao, {backgroundColor: fundo}]}>
      <Text style={[styles.etiqueta, cor]}>
        {empate ? 'EMPATE' : 'MELHOR OPÇÃO'}
      </Text>
      <Text style={[styles.titulo, cor]}>
        {empate
          ? 'Tanto faz'
          : resultado.melhor === 'etanol'
            ? 'Abasteça com etanol'
            : 'Abasteça com gasolina'}
      </Text>
      <Text style={[styles.destaque, cor]}>
        {empate
          ? 'Os dois custam o mesmo por km rodado.'
          : `Economia de ${formatarPct(
              resultado.economiaPct / 100,
            )} por km rodado.`}
      </Text>
      <View style={[styles.painel, {backgroundColor: cores.cartao}]}>
        <Medidor limite={limite} razao={razao} />
        <Text style={[detalhe, styles.limite]}>
          {`Etanol compensa até ${formatarReais(resultado.precoLimiteEtanol)}`}
        </Text>
        <Text style={detalhe}>
          O etanol custa {formatarPct(razao)} do preço da gasolina.
        </Text>
        {resultado.consumoIncompleto && (
          <Text style={detalhe}>
            Para comparar pelo custo por km, informe o consumo (km/l) dos dois
            combustíveis.
          </Text>
        )}
        {custoKmEtanol !== undefined && custoKmGasolina !== undefined && (
          <Text style={detalhe}>
            Custo por km: etanol {formatarReais(custoKmEtanol)} · gasolina{' '}
            {formatarReais(custoKmGasolina)}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {borderRadius: 24, padding: 8, paddingTop: 18},
  aviso: {fontSize: 16, padding: 12, paddingTop: 2},
  etiqueta: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginHorizontal: 12,
  },
  titulo: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 34,
    marginHorizontal: 12,
    marginTop: 4,
  },
  destaque: {
    fontSize: 16,
    marginBottom: 14,
    marginHorizontal: 12,
    marginTop: 4,
  },
  painel: {borderRadius: 18, padding: 14},
  limite: {fontSize: 17, fontWeight: '700', marginTop: 12},
  detalhe: {fontSize: 14, lineHeight: 20, marginTop: 4},
});
