// utils.js — funções pequenas reaproveitadas em várias telas

// Estados do Brasil (sigla), usado nos campos "Estado (UF)"
export const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO',
];

// Gera as iniciais de um nome, usadas no "avatar" das tabelas
export function obterIniciais(nome) {
  if (!nome) return '';
  const partes = nome.trim().split(' ').filter(Boolean);
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}