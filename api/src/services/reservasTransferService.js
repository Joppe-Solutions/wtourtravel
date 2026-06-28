const TIPOS_PRECIFICACAO_VALIDOS = ['fixed', 'per_km', 'per_hour', 'fixed_plus_km'];

function num(valor) {
  if (valor === '' || valor == null) return 0;
  return Number(valor) || 0;
}

function aplicarPercentuais(subtotal, impostoConfig) {
  const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
  const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;
  const imposto = (subtotal * percImposto) / 100;
  const maquina = (subtotal * percMaquina) / 100;
  return {
    subtotal,
    imposto,
    maquina,
    total: subtotal + imposto + maquina,
  };
}

function calcularSubtotalLegada(tipoPrecificacao, valorBase, valorUnitario, km, horas) {
  switch (tipoPrecificacao) {
    case 'per_km':
      return valorUnitario * km;
    case 'per_hour':
      return valorUnitario * horas;
    case 'fixed_plus_km':
      return valorBase + valorUnitario * km;
    case 'fixed':
    default:
      return valorBase;
  }
}

async function obterValorCategoria(prisma, categoriaVeiculoId) {
  if (!categoriaVeiculoId) return 0;
  const cat = await prisma.categoriaVeiculo.findUnique({ where: { id: Number(categoriaVeiculoId) } });
  return cat?.valor != null ? Number(cat.valor) : 0;
}

async function obterTarifa(prisma, tarifaId) {
  if (!tarifaId) return null;
  return prisma.tarifa.findUnique({ where: { id: Number(tarifaId) } });
}

function resolverValoresTarifa(tarifa, tipoPrecificacao, valorBase, valorUnitario) {
  let base = num(valorBase);
  let unit = num(valorUnitario);
  if (!tarifa) return { base, unit };

  if (tarifa.valorBaseOperacional != null) base = Number(tarifa.valorBaseOperacional);
  if (['per_km', 'fixed_plus_km'].includes(tipoPrecificacao) && tarifa.valorPorKm != null) {
    unit = Number(tarifa.valorPorKm);
  }
  if (tipoPrecificacao === 'per_hour' && tarifa.valorPorHora != null) {
    unit = Number(tarifa.valorPorHora);
  }
  return { base, unit };
}

async function calcularExtrasCentavos(prisma, extraItens = []) {
  if (!extraItens.length) return 0;
  let total = 0;
  for (const item of extraItens) {
    const qtd = Math.max(1, Number(item.quantidade) || 1);
    if (item.valorUnitarioCentavos != null) {
      total += Number(item.valorUnitarioCentavos) * qtd;
      continue;
    }
    const extra = await prisma.extra.findUnique({ where: { id: Number(item.extraId) } });
    if (extra) total += Math.round(Number(extra.valor) * 100) * qtd;
  }
  return total;
}

async function calcularValorTransferCentavos(prisma, params) {
  const {
    tipoPrecificacao = 'fixed',
    tipoServico = 'transfer_in',
    categoriaVeiculoId,
    tarifaId,
    valorBase,
    valorUnitario,
    kmEstimados,
    kmVoltaEstimados,
    horasEstimadas,
    valorVoltaCentavos,
    passageiros,
    extraItens,
  } = params;

  if (!TIPOS_PRECIFICACAO_VALIDOS.includes(tipoPrecificacao)) {
    throw new Error('Tipo de precificação inválido.');
  }

  const [impostoConfig, valorCategoria, tarifa] = await Promise.all([
    prisma.impostoConfiguracao.findFirst(),
    obterValorCategoria(prisma, categoriaVeiculoId),
    obterTarifa(prisma, tarifaId),
  ]);

  const kmIda = num(kmEstimados);
  const kmVolta = num(kmVoltaEstimados);
  const horas = num(horasEstimadas);

  let { base, unit } = resolverValoresTarifa(tarifa, tipoPrecificacao, valorBase, valorUnitario);
  if (!base && tipoPrecificacao === 'fixed') base = valorCategoria;
  if (!unit) unit = valorCategoria;

  let subtotalIda = calcularSubtotalLegada(tipoPrecificacao, base, unit, kmIda, horas);

  if (tipoServico === 'shared_shuttle') {
    const assentos = Math.max(1, num(passageiros) || 1);
    subtotalIda *= assentos;
  }

  let subtotalVolta = 0;
  if (tipoServico === 'round_trip') {
    if (valorVoltaCentavos != null && valorVoltaCentavos > 0) {
      subtotalVolta = Number(valorVoltaCentavos) / 100;
    } else {
      subtotalVolta = calcularSubtotalLegada(tipoPrecificacao, base, unit, kmVolta || kmIda, horas);
    }
  }

  const valorMinimo = tarifa?.valorMinimo != null ? Number(tarifa.valorMinimo) : 0;
  let subtotalServico = subtotalIda + subtotalVolta;
  if (valorMinimo > 0 && subtotalServico < valorMinimo) {
    subtotalServico = valorMinimo;
  }

  const extrasCentavos = await calcularExtrasCentavos(prisma, extraItens);
  subtotalServico += extrasCentavos / 100;

  const { total } = aplicarPercentuais(subtotalServico, impostoConfig);
  return Math.round(total * 100);
}

module.exports = {
  TIPOS_PRECIFICACAO_VALIDOS,
  calcularValorTransferCentavos,
  calcularExtrasCentavos,
};
