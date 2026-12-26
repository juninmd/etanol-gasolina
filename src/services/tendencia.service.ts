import {validarHistorico} from '../lib/tendencia';
import {criarLeitorPorUf} from './porUf';

/** Preços das últimas semanas na UF ("BR" para o Brasil); null se indisponível. */
export const {carregar: carregarHistorico, limpar: limparCacheHistorico} =
  criarLeitorPorUf('historico', validarHistorico);
