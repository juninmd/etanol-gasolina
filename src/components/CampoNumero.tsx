import React from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import {base, useCores} from '../theme';

type Props = {
  rotulo: string;
  valor: string;
  placeholder?: string;
  /** Cor do combustível: marca o campo e liga o preço à resposta. */
  marca?: string;
  /** Preço: número grande, é o que a pessoa vem conferir. */
  grande?: boolean;
  onChange: (texto: string) => void;
};

export default function CampoNumero({
  rotulo,
  valor,
  placeholder,
  marca,
  grande,
  onChange,
}: Props) {
  const cores = useCores();
  return (
    <View style={styles.caixa}>
      <View style={styles.rotulo}>
        {marca && <View style={[styles.marca, {backgroundColor: marca}]} />}
        <Text style={[base.rotulo, styles.texto, {color: cores.suave}]}>
          {rotulo}
        </Text>
      </View>
      <TextInput
        accessibilityLabel={rotulo}
        keyboardType="decimal-pad"
        onChangeText={(texto) => onChange(texto.replace(/[^0-9.,]/g, ''))}
        placeholder={placeholder}
        placeholderTextColor={cores.suave}
        style={[
          base.campo,
          grande && styles.grande,
          {
            backgroundColor: cores.cartao,
            borderColor: cores.borda,
            color: cores.texto,
          },
        ]}
        value={valor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // minWidth: na web o input tem largura própria e estouraria a linha em telas estreitas.
  caixa: {flex: 1, minWidth: 0},
  rotulo: {alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 6},
  marca: {borderRadius: 3, height: 10, width: 10},
  texto: {marginBottom: 0},
  grande: {
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    minHeight: 62,
    minWidth: 0,
  },
});
