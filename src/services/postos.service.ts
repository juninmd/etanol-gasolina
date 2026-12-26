import {validarPostos} from '../lib/postos';
import {criarLeitorPorUf} from './porUf';

/** Postos da UF com preços da ANP; null se estiver indisponível. */
export const {carregar: carregarPostos, limpar: limparCachePostos} =
  criarLeitorPorUf('postos', validarPostos);
