function somenteNumeros(valor) {
  return valor.replace(/\D/g, '');
}

export function maskCPF(valor) {
  return somenteNumeros(valor)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function maskCpfOuPassaporte(valor) {
  if (/[a-zA-Z]/.test(valor)) return valor.toUpperCase();
  return maskCPF(valor);
}

export function maskCNPJ(valor) {
  return somenteNumeros(valor)
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

// Detecta pelo tamanho do número se é CPF (11 dígitos) ou CNPJ (14 dígitos)
export function maskCpfCnpj(valor) {
  const numeros = somenteNumeros(valor);
  if (numeros.length <= 11) return maskCPF(valor);
  return maskCNPJ(valor);
}

export function maskTelefone(valor) {
  const numeros = somenteNumeros(valor).slice(0, 11);
  if (numeros.length <= 10) {
    return numeros.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  }
  return numeros.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

export function maskCEP(valor) {
  return somenteNumeros(valor).slice(0, 8).replace(/(\d{5})(\d{1,3})$/, '$1-$2');
}