export const TIPOS_PRECIFICACAO_TRANSFER = [
  { valor: 'fixed', rotulo: 'Valor fixo' },
  { valor: 'per_km', rotulo: 'Por km' },
  { valor: 'per_hour', rotulo: 'Por hora' },
  { valor: 'fixed_plus_km', rotulo: 'Fixo + por km' },
];

export const VALORES_TIPOS_PRECIFICACAO = TIPOS_PRECIFICACAO_TRANSFER.map((t) => t.valor);

export function rotuloTipoPrecificacao(valor) {
  return TIPOS_PRECIFICACAO_TRANSFER.find((t) => t.valor === valor)?.rotulo || valor;
}

function num(valor) {
  if (valor === '' || valor == null) return 0;
  return Number(valor) || 0;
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

function linhasLegada(tipoPrecificacao, valorBase, valorUnitario, km, horas, rotuloLeg = '') {
  const prefixo = rotuloLeg ? `${rotuloLeg} — ` : '';
  const linhas = [];
  switch (tipoPrecificacao) {
    case 'per_km':
      if (valorUnitario > 0 && km > 0) {
        linhas.push({ item: `${prefixo}Distância (${km} km × R$ ${valorUnitario.toFixed(2)}/km)`, valor: valorUnitario * km });
      }
      break;
    case 'per_hour':
      if (valorUnitario > 0 && horas > 0) {
        linhas.push({ item: `${prefixo}Tempo (${horas} h × R$ ${valorUnitario.toFixed(2)}/h)`, valor: valorUnitario * horas });
      }
      break;
    case 'fixed_plus_km': {
      const porKm = valorUnitario * km;
      if (valorBase > 0) linhas.push({ item: `${prefixo}Valor base fixo`, valor: valorBase });
      if (valorUnitario > 0 && km > 0) {
        linhas.push({ item: `${prefixo}Distância (${km} km × R$ ${valorUnitario.toFixed(2)}/km)`, valor: porKm });
      }
      break;
    }
    case 'fixed':
    default:
      if (valorBase > 0) linhas.push({ item: `${prefixo}Valor fixo do serviço`, valor: valorBase });
      break;
  }
  return linhas;
}

function resolverExtras(form, extrasCatalogo) {
  const selecionados = form.extrasSelecionados || [];
  const linhas = [];
  let subtotal = 0;

  selecionados.forEach(({ extraId, quantidade }) => {
    const extra = extrasCatalogo.find((e) => e.id === Number(extraId));
    if (!extra || !quantidade) return;
    const qtd = Math.max(1, Number(quantidade));
    const unit = Number(extra.valor) || 0;
    const total = unit * qtd;
    subtotal += total;
    linhas.push({ item: `${extra.nome} × ${qtd}`, valor: total });
  });

  return { linhas, subtotal };
}

export function calcularPreviaTransfer(form, categoria, impostoConfig, { extrasCatalogo = [], tarifa = null } = {}) {
  const kmIda = num(form.kmEstimados);
  const kmVolta = num(form.kmVoltaEstimados);
  const horas = num(form.horasEstimadas);
  const valorCategoria = categoria?.valor != null ? Number(categoria.valor) : 0;

  let valorBase = num(form.valorBase);
  let valorUnitario = num(form.valorUnitario);
  const tipoPrecificacao = form.tipoPrecificacao || 'fixed';

  if (tarifa) {
    if (tarifa.valorBaseOperacional != null) valorBase = Number(tarifa.valorBaseOperacional);
    if (tipoPrecificacao === 'per_km' || tipoPrecificacao === 'fixed_plus_km') {
      if (tarifa.valorPorKm != null) valorUnitario = Number(tarifa.valorPorKm);
    }
    if (tipoPrecificacao === 'per_hour' && tarifa.valorPorHora != null) {
      valorUnitario = Number(tarifa.valorPorHora);
    }
    if (tipoPrecificacao === 'fixed' && tarifa.valorBaseOperacional != null) {
      valorBase = Number(tarifa.valorBaseOperacional);
    }
    if (tarifa.valorMinimo != null) {
      /* aplicado após cálculo da perna */
    }
  }

  if (!valorBase && tipoPrecificacao === 'fixed') valorBase = valorCategoria;
  if (!valorUnitario) valorUnitario = valorCategoria;

  const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
  const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;

  const linhas = [];
  let subtotalIda = calcularSubtotalLegada(tipoPrecificacao, valorBase, valorUnitario, kmIda, horas);
  linhas.push(...linhasLegada(tipoPrecificacao, valorBase, valorUnitario, kmIda, horas, form.tipoServico === 'round_trip' ? 'Ida' : ''));

  if (form.tipoServico === 'shared_shuttle') {
    const assentos = Math.max(1, num(form.passageiros));
    if (assentos > 1 && subtotalIda > 0) {
      const porAssento = subtotalIda;
      subtotalIda = porAssento * assentos;
      linhas.push({ item: `${assentos} assento(s) × R$ ${porAssento.toFixed(2)}`, valor: subtotalIda });
    }
  }

  let subtotalVolta = 0;
  if (form.tipoServico === 'round_trip') {
    const voltaManual = num(form.valorVoltaReais);
    if (voltaManual > 0) {
      subtotalVolta = voltaManual;
      linhas.push({ item: 'Volta — valor informado', valor: subtotalVolta });
    } else {
      subtotalVolta = calcularSubtotalLegada(tipoPrecificacao, valorBase, valorUnitario, kmVolta || kmIda, horas);
      linhas.push(...linhasLegada(tipoPrecificacao, valorBase, valorUnitario, kmVolta || kmIda, horas, 'Volta'));
    }
  }

  const valorMinimo = tarifa?.valorMinimo != null ? Number(tarifa.valorMinimo) : 0;
  if (valorMinimo > 0 && subtotalIda + subtotalVolta < valorMinimo) {
    linhas.push({ item: `Ajuste valor mínimo (R$ ${valorMinimo.toFixed(2)})`, valor: valorMinimo - subtotalIda - subtotalVolta });
    subtotalIda = Math.max(subtotalIda, valorMinimo - subtotalVolta);
  }

  const { linhas: linhasExtras, subtotal: subtotalExtras } = resolverExtras(form, extrasCatalogo);
  linhas.push(...linhasExtras);

  const subtotalServico = subtotalIda + subtotalVolta + subtotalExtras;
  const valorImposto = (subtotalServico * percImposto) / 100;
  const valorMaquina = (subtotalServico * percMaquina) / 100;

  if (percImposto > 0) linhas.push({ item: `Imposto (${percImposto}%)`, valor: valorImposto });
  if (percMaquina > 0) linhas.push({ item: `Taxa máquina (${percMaquina}%)`, valor: valorMaquina });

  const valorTotal = subtotalServico + valorImposto + valorMaquina;

  if (tarifa) {
    const wtt = Number(tarifa.valorWtt || 0);
    const vend = Number(tarifa.valorVendedor || 0);
    const ger = Number(tarifa.valorGerente || 0);
    if (wtt || vend || ger) {
      linhas.push({
        item: `Tarifário — WTT R$ ${wtt.toFixed(2)} | Vendedor R$ ${vend.toFixed(2)} | Gerente R$ ${ger.toFixed(2)}`,
        valor: 0,
        informativo: true,
      });
    }
  }

  const valorInformado = num(form.valorReais);
  if (form.valorManual && valorInformado > 0 && Math.abs(valorInformado - valorTotal) > 0.01) {
    linhas.push({
      item: `Calculado R$ ${valorTotal.toFixed(2)} | Informado R$ ${valorInformado.toFixed(2)}`,
      valor: valorInformado - valorTotal,
      destaque: true,
    });
  }

  return {
    tipoPrecificacao,
    km: kmIda,
    kmVolta,
    horas,
    valorBase,
    valorUnitario,
    subtotalIda,
    subtotalVolta,
    subtotalExtras,
    subtotalServico,
    valorImposto,
    valorMaquina,
    valorTotal,
    valorCalculado: valorTotal,
    linhas,
  };
}

export function sugerirCamposPrecificacao(tipoPrecificacao, categoria, camposAtuais = {}, tarifa = null) {
  const valorCategoria = categoria?.valor != null ? String(Number(categoria.valor)) : '';
  const next = { ...camposAtuais };

  const baseTarifa = tarifa?.valorBaseOperacional != null ? String(Number(tarifa.valorBaseOperacional)) : null;
  const kmTarifa = tarifa?.valorPorKm != null ? String(Number(tarifa.valorPorKm)) : null;
  const horaTarifa = tarifa?.valorPorHora != null ? String(Number(tarifa.valorPorHora)) : null;

  if (tipoPrecificacao === 'fixed') {
    next.valorBase = baseTarifa || camposAtuais.valorBase || valorCategoria;
  }
  if (['per_km', 'fixed_plus_km'].includes(tipoPrecificacao)) {
    next.valorUnitario = kmTarifa || camposAtuais.valorUnitario || valorCategoria;
  }
  if (tipoPrecificacao === 'per_hour') {
    next.valorUnitario = horaTarifa || camposAtuais.valorUnitario || valorCategoria;
  }
  if (tipoPrecificacao === 'fixed_plus_km') {
    next.valorBase = baseTarifa || camposAtuais.valorBase || valorCategoria;
  }
  if (tarifa?.tarifaTipoPrecificacao) {
    next.tipoPrecificacao = tarifa.tarifaTipoPrecificacao;
  }

  return next;
}

export function aplicarTarifaAoForm(form, tarifa, categoria) {
  if (!tarifa) return form;
  const tipoPrec = tarifa.tarifaTipoPrecificacao || form.tipoPrecificacao;
  const sugeridos = sugerirCamposPrecificacao(tipoPrec, categoria, {
    valorBase: form.valorBase,
    valorUnitario: form.valorUnitario,
  }, tarifa);
  return {
    ...form,
    tarifaId: String(tarifa.id),
    tipoPrecificacao: sugeridos.tipoPrecificacao || tipoPrec,
    valorBase: sugeridos.valorBase ?? form.valorBase,
    valorUnitario: sugeridos.valorUnitario ?? form.valorUnitario,
    valorManual: false,
  };
}
