import AsyncStorage from '@react-native-async-storage/async-storage';

/** O que o app lembra entre uma abertura e outra. Fica só no aparelho. */
export type Guardado = {
  local: {uf: string; cidade: string | null};
  consumo: {gasolina: string; etanol: string};
};

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null;

const VALIDAR: {[C in keyof Guardado]: (v: unknown) => v is Guardado[C]} = {
  local: (v): v is Guardado['local'] =>
    objeto(v) &&
    typeof v.uf === 'string' &&
    (v.cidade === null || typeof v.cidade === 'string'),
  consumo: (v): v is Guardado['consumo'] =>
    objeto(v) && typeof v.gasolina === 'string' && typeof v.etanol === 'string',
};

const chave = (nome: keyof Guardado) => `etanol-gasolina:${nome}`;

/** null se não houver nada guardado ou se o conteúdo não servir. */
export async function lerGuardado<C extends keyof Guardado>(
  nome: C,
): Promise<Guardado[C] | null> {
  try {
    const valor: unknown = JSON.parse(
      (await AsyncStorage.getItem(chave(nome))) ?? 'null',
    );
    return VALIDAR[nome](valor) ? valor : null;
  } catch {
    return null;
  }
}

/** Guarda o valor; null apaga. Sem armazenamento, o app só deixa de lembrar. */
export async function guardar<C extends keyof Guardado>(
  nome: C,
  valor: Guardado[C] | null,
): Promise<void> {
  try {
    await (valor
      ? AsyncStorage.setItem(chave(nome), JSON.stringify(valor))
      : AsyncStorage.removeItem(chave(nome)));
  } catch {
    // Navegador com armazenamento bloqueado ou aparelho sem espaço.
  }
}
