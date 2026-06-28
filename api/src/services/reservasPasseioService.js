const prisma = require('../prismaClient');

const TIPO_PRIVATIVO = 'passeio_privativo';
const TIPO_COMPARTILHADO = 'passeio_compartilhado';

const INCLUDE_PRIVATIVO = {
  passageiro: true,
  categoriaVeiculo: true,
  guia: true,
  guiaValorHorario: true,
  tarifa: true,
  operador: true,
  passeioItens: { include: { passeio: true }, orderBy: { ordem: 'asc' } },
  restauranteItens: { include: { restaurante: true } },
  itinerarioItens: { include: { itinerario: true }, orderBy: { ordem: 'asc' } },
};

const INCLUDE_COMPARTILHADO = {
  passageiro: true,
  atracao: { include: { fornecedor: true } },
  tarifa: true,
  operador: true,
};

function gerarCodigo(prefixo) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = prefixo;
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function gerarCodigoUnico(prefixo) {
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const codigo = gerarCodigo(prefixo);
    const existente = await prisma.reservaOperacional.findUnique({ where: { codigo } });
    if (!existente) return codigo;
  }
  throw new Error('Não foi possível gerar código único para a reserva');
}

function aplicarPercentuais(subtotalParcial, impostoConfig) {
  const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
  const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;
  return subtotalParcial + (subtotalParcial * percImposto) / 100 + (subtotalParcial * percMaquina) / 100;
}

function parseNumero(valor, fallback = 0) {
  if (valor === '' || valor == null) return fallback;
  return Number(valor);
}

function parseData(valor) {
  if (!valor) return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function parseHorario(valor) {
  if (!valor || typeof valor !== 'string' || !/^\d{2}:\d{2}$/.test(valor)) return null;
  const data = new Date(`1970-01-01T${valor}:00`);
  return Number.isNaN(data.getTime()) ? null : data;
}

function calcularTotaisPrivativo(reserva, impostoConfig) {
  const passeios = (reserva.passeioItens || [])
    .sort((a, b) => a.ordem - b.ordem)
    .map((item) => ({
      ordem: item.ordem,
      passeioId: item.passeioId,
      nome: item.passeio.nome,
      cidade: item.passeio.cidade,
      valorAdulto: item.passeio.valorAdulto,
      valorCrianca: item.passeio.valorCrianca,
      valorIdoso: item.passeio.valorIdoso,
    }));

  const restaurantes = (reserva.restauranteItens || []).map((r) => ({
    id: r.restauranteId,
    nome: r.restaurante.nome,
    valorAdulto: r.restaurante.valorAdulto,
    valorCrianca: r.restaurante.valorCrianca,
    valorIdoso: r.restaurante.valorIdoso,
  }));

  const somaAtracoesAdulto = passeios.reduce((s, p) => s + Number(p.valorAdulto || 0), 0);
  const somaAtracoesCrianca = passeios.reduce((s, p) => s + Number(p.valorCrianca || 0), 0);
  const somaAtracoesIdoso = passeios.reduce((s, p) => s + Number(p.valorIdoso || 0), 0);

  const somaRestaurantesAdulto = restaurantes.reduce((s, r) => s + Number(r.valorAdulto || 0), 0);
  const somaRestaurantesCrianca = restaurantes.reduce((s, r) => s + Number(r.valorCrianca || 0), 0);
  const somaRestaurantesIdoso = restaurantes.reduce((s, r) => s + Number(r.valorIdoso || 0), 0);

  const tarifa = reserva.tarifa;
  const componentesTarifa = tarifa
    ? Number(tarifa.valorWtt || 0) + Number(tarifa.valorVendedor || 0) + Number(tarifa.valorGerente || 0)
    : 0;

  const subtotalParcialAdulto = somaAtracoesAdulto + somaRestaurantesAdulto + componentesTarifa;
  const subtotalParcialCrianca = somaAtracoesCrianca + somaRestaurantesCrianca + componentesTarifa;
  const subtotalParcialIdoso = somaAtracoesIdoso + somaRestaurantesIdoso + componentesTarifa;

  const totalAdultos = aplicarPercentuais(subtotalParcialAdulto, impostoConfig) * (reserva.quantidadeAdultos || 0);
  const totalCriancas = aplicarPercentuais(subtotalParcialCrianca, impostoConfig) * (reserva.quantidadeCriancas || 0);
  const totalIdosos = aplicarPercentuais(subtotalParcialIdoso, impostoConfig) * (reserva.quantidadeIdosos || 0);

  const valorGuia = reserva.guiaValorHorario ? Number(reserva.guiaValorHorario.valor) : 0;
  const valorCategoriaVeiculo = reserva.categoriaVeiculo ? Number(reserva.categoriaVeiculo.valor) : 0;

  return {
    passeios,
    restaurantes,
    subtotalParcialAdulto,
    subtotalParcialCrianca,
    subtotalParcialIdoso,
    totalAdultos,
    totalCriancas,
    totalIdosos,
    valorGuia,
    valorCategoriaVeiculo,
    valorTotal: totalAdultos + totalCriancas + totalIdosos + valorGuia + valorCategoriaVeiculo,
  };
}

function formatarPasseioPrivativo(reserva, impostoConfig) {
  const totais = calcularTotaisPrivativo(reserva, impostoConfig);
  return {
    id: reserva.id,
    codigo: reserva.codigo,
    nome: reserva.descricao,
    descricao: reserva.descricao,
    dataHora: reserva.dataHora,
    status: reserva.statusPasseio,
    observacoes: reserva.observacoesPasseio,
    categoriaVeiculoId: reserva.categoriaVeiculoId,
    categoriaVeiculo: reserva.categoriaVeiculo,
    guiaId: reserva.guiaId,
    guia: reserva.guia,
    guiaValorHorarioId: reserva.guiaValorHorarioId,
    guiaValorHorario: reserva.guiaValorHorario,
    tarifaId: reserva.tarifaId,
    tarifa: reserva.tarifa,
    quantidadeAdultos: reserva.quantidadeAdultos,
    quantidadeCriancas: reserva.quantidadeCriancas,
    quantidadeIdosos: reserva.quantidadeIdosos,
    passageiroId: reserva.passageiroId,
    passageiro: reserva.passageiro,
    operadorId: reserva.operadorId,
    operador: reserva.operador,
    formaPagamento: reserva.formaPagamento,
    modalidadePagamento: reserva.modalidadePagamento,
    dataPagamento: reserva.dataPagamento,
    numeroParcelas: reserva.numeroParcelas,
    valorParcela: reserva.valorParcela,
    comprovantePagamento: reserva.comprovantePagamento,
    statusAprovacao: reserva.statusAprovacao,
    motivoNegacao: reserva.motivoNegacao,
    criadoEm: reserva.criadoEm,
    tipoServico: reserva.tipoServico,
    // Embarque e desembarque
    guiaHorarioApresentacao: reserva.guiaHorarioApresentacao,
    locaisEmbarque: reserva.localEmbarque,
    localDesembarque: reserva.localDesembarque,
    observacoesEmbarque: reserva.observacoesEmbarque,
    // Itinerários (locais visitados)
    itinerariosDoPasseio: (reserva.itinerarioItens || []).map((item) => ({
      id: item.itinerarioId,
      nome: item.itinerario.nome,
      classificacao: item.itinerario.classificacao,
      descricao: item.itinerario.descricao,
      ordem: item.ordem,
    })),
    ...totais,
  };
}

async function calcularValoresCompartilhado(atracaoId, tarifaId, quantidadeAdultos, quantidadeCriancas, quantidadeIdosos) {
  const atracao = await prisma.passeio.findUnique({ where: { id: atracaoId } });
  if (!atracao) throw new Error('Atração não encontrada');

  const tarifa = await prisma.tarifa.findUnique({ where: { id: tarifaId } });
  if (!tarifa) throw new Error('Tarifa não encontrada');

  const impostoConfig = await prisma.impostoConfiguracao.findFirst();
  const componentesTarifa = Number(tarifa.valorWtt || 0) + Number(tarifa.valorVendedor || 0) + Number(tarifa.valorGerente || 0);

  const subtotalParcialAdulto = Number(atracao.valorAdulto || 0) + componentesTarifa;
  const subtotalParcialCrianca = Number(atracao.valorCrianca || 0) + componentesTarifa;
  const subtotalParcialIdoso = Number(atracao.valorIdoso || 0) + componentesTarifa;

  const subtotalFinalAdulto = aplicarPercentuais(subtotalParcialAdulto, impostoConfig);
  const subtotalFinalCrianca = aplicarPercentuais(subtotalParcialCrianca, impostoConfig);
  const subtotalFinalIdoso = aplicarPercentuais(subtotalParcialIdoso, impostoConfig);

  const totalAdultos = subtotalFinalAdulto * quantidadeAdultos;
  const totalCriancas = subtotalFinalCrianca * quantidadeCriancas;
  const totalIdosos = subtotalFinalIdoso * quantidadeIdosos;

  return {
    subtotalParcialAdulto,
    subtotalParcialCrianca,
    subtotalParcialIdoso,
    subtotalFinalAdulto,
    subtotalFinalCrianca,
    subtotalFinalIdoso,
    totalAdultos,
    totalCriancas,
    totalIdosos,
    valorTotal: totalAdultos + totalCriancas + totalIdosos,
    valorCentavos: Math.round((totalAdultos + totalCriancas + totalIdosos) * 100),
  };
}

function formatarPasseioCompartilhado(reserva) {
  return {
    id: reserva.id,
    codigo: reserva.codigo,
    passageiroId: reserva.passageiroId,
    passageiro: reserva.passageiro,
    atracaoId: reserva.atracaoId,
    atracao: reserva.atracao,
    tarifaId: reserva.tarifaId,
    tarifa: reserva.tarifa,
    quantidadeAdultos: reserva.quantidadeAdultos,
    quantidadeCriancas: reserva.quantidadeCriancas,
    quantidadeIdosos: reserva.quantidadeIdosos,
    subtotalParcialAdulto: reserva.subtotalParcialAdulto,
    subtotalParcialCrianca: reserva.subtotalParcialCrianca,
    subtotalParcialIdoso: reserva.subtotalParcialIdoso,
    subtotalFinalAdulto: reserva.subtotalFinalAdulto,
    subtotalFinalCrianca: reserva.subtotalFinalCrianca,
    subtotalFinalIdoso: reserva.subtotalFinalIdoso,
    totalAdultos: reserva.totalAdultos,
    totalCriancas: reserva.totalCriancas,
    totalIdosos: reserva.totalIdosos,
    valorTotal: reserva.valorCentavos != null ? Number(reserva.valorCentavos) / 100 : Number(reserva.totalAdultos || 0) + Number(reserva.totalCriancas || 0) + Number(reserva.totalIdosos || 0),
    operadorId: reserva.operadorId,
    operador: reserva.operador,
    formaPagamento: reserva.formaPagamento,
    modalidadePagamento: reserva.modalidadePagamento,
    dataPagamento: reserva.dataPagamento,
    numeroParcelas: reserva.numeroParcelas,
    valorParcela: reserva.valorParcela,
    comprovantePagamento: reserva.comprovantePagamento,
    statusAprovacao: reserva.statusAprovacao,
    motivoNegacao: reserva.motivoNegacao,
    dataHora: reserva.dataHora,
    criadoEm: reserva.criadoEm,
    tipoServico: reserva.tipoServico,
  };
}

async function buscarPrivativoPorId(id) {
  const reserva = await prisma.reservaOperacional.findFirst({
    where: {
      OR: [{ id: Number(id) }, { legacyItinerarioId: Number(id) }],
      tipoServico: TIPO_PRIVATIVO,
    },
    include: INCLUDE_PRIVATIVO,
  });
  return reserva;
}

async function buscarCompartilhadoPorId(id) {
  return prisma.reservaOperacional.findFirst({
    where: {
      OR: [{ id: Number(id) }, { legacyCompartilhadoId: Number(id) }],
      tipoServico: TIPO_COMPARTILHADO,
    },
    include: INCLUDE_COMPARTILHADO,
  });
}

async function listarPasseiosPrivativos() {
  const impostoConfig = await prisma.impostoConfiguracao.findFirst();
  const reservas = await prisma.reservaOperacional.findMany({
    where: { tipoServico: TIPO_PRIVATIVO },
    orderBy: { id: 'desc' },
    include: INCLUDE_PRIVATIVO,
  });
  return reservas.map((r) => formatarPasseioPrivativo(r, impostoConfig));
}

async function listarPasseiosCompartilhados() {
  const reservas = await prisma.reservaOperacional.findMany({
    where: { tipoServico: TIPO_COMPARTILHADO },
    orderBy: { id: 'desc' },
    include: INCLUDE_COMPARTILHADO,
  });
  return reservas.map(formatarPasseioCompartilhado);
}

async function criarPasseioPrivativo(body) {
  const {
    descricao, dataHora, status, observacoes, passeioIds, restauranteIds,
    categoriaVeiculoId, guiaId, guiaValorHorarioId, tarifaId,
    quantidadeAdultos, quantidadeCriancas, quantidadeIdosos,
    passageiroId, operadorId, formaPagamento, modalidadePagamento,
    dataPagamento, numeroParcelas, valorParcela, comprovantePagamento,
    statusAprovacao, motivoNegacao,
    // Novos campos
    guiaHorarioApresentacao, locaisEmbarque, localDesembarque,
    observacoesEmbarque, itinerarioIds,
  } = body;

  if (!passageiroId) throw new Error('Selecione o cliente.');
  if (!Array.isArray(passeioIds) || passeioIds.length === 0) {
    throw new Error('Selecione ao menos uma atração');
  }

  const adultos = parseNumero(quantidadeAdultos);
  const criancas = parseNumero(quantidadeCriancas);
  const idosos = parseNumero(quantidadeIdosos);
  const codigo = await gerarCodigoUnico('PP');

  const reserva = await prisma.reservaOperacional.create({
    data: {
      codigo,
      status: 'requested',
      tipoServico: TIPO_PRIVATIVO,
      origemReserva: 'website',
      passageiroId: Number(passageiroId),
      passageiros: Math.max(adultos + criancas + idosos, 1),
      categoriaVeiculoId: categoriaVeiculoId ? Number(categoriaVeiculoId) : null,
      dataHora: parseData(dataHora),
      descricao: descricao || null,
      statusPasseio: status || 'Planejado',
      observacoesPasseio: observacoes || null,
      guiaId: guiaId ? Number(guiaId) : null,
      guiaValorHorarioId: guiaValorHorarioId ? Number(guiaValorHorarioId) : null,
      tarifaId: tarifaId ? Number(tarifaId) : null,
      quantidadeAdultos: adultos,
      quantidadeCriancas: criancas,
      quantidadeIdosos: idosos,
      operadorId: operadorId ? Number(operadorId) : null,
      // Embarque e desembarque
      guiaHorarioApresentacao: parseHorario(guiaHorarioApresentacao),
      localEmbarque: locaisEmbarque || null,
      localDesembarque: localDesembarque || null,
      observacoesEmbarque: observacoesEmbarque || null,
      formaPagamento: formaPagamento || null,
      modalidadePagamento: modalidadePagamento || null,
      dataPagamento: parseData(dataPagamento),
      numeroParcelas: numeroParcelas !== '' && numeroParcelas != null ? Number(numeroParcelas) : null,
      valorParcela: valorParcela !== '' && valorParcela != null ? Number(valorParcela) : null,
      comprovantePagamento: comprovantePagamento || null,
      statusAprovacao: statusAprovacao || 'Pendente',
      motivoNegacao: motivoNegacao || null,
      passeioItens: {
        create: passeioIds.map((passeioId, indice) => ({
          passeioId: Number(passeioId),
          ordem: indice + 1,
        })),
      },
      restauranteItens: {
        create: (restauranteIds || []).map((restauranteId) => ({
          restauranteId: Number(restauranteId),
        })),
      },
      itinerarioItens: {
        create: (itinerarioIds || []).map((itinerarioId, indice) => ({
          itinerarioId: Number(itinerarioId),
          ordem: indice + 1,
        })),
      },
    },
    include: INCLUDE_PRIVATIVO,
  });

  const impostoConfig = await prisma.impostoConfiguracao.findFirst();
  return formatarPasseioPrivativo(reserva, impostoConfig);
}

async function atualizarPasseioPrivativo(id, body) {
  const reserva = await buscarPrivativoPorId(id);
  if (!reserva) throw new Error('Registro não encontrado');

  const atualizacaoParcial = body.passeioIds === undefined;
  const dadosPagamento = {
    ...(body.passageiroId !== undefined ? { passageiroId: body.passageiroId ? Number(body.passageiroId) : null } : {}),
    ...(body.operadorId !== undefined ? { operadorId: body.operadorId ? Number(body.operadorId) : null } : {}),
    ...(body.formaPagamento !== undefined ? { formaPagamento: body.formaPagamento || null } : {}),
    ...(body.modalidadePagamento !== undefined ? { modalidadePagamento: body.modalidadePagamento || null } : {}),
    ...(body.dataPagamento !== undefined ? { dataPagamento: parseData(body.dataPagamento) } : {}),
    ...(body.numeroParcelas !== undefined ? { numeroParcelas: body.numeroParcelas !== '' && body.numeroParcelas != null ? Number(body.numeroParcelas) : null } : {}),
    ...(body.valorParcela !== undefined ? { valorParcela: body.valorParcela !== '' && body.valorParcela != null ? Number(body.valorParcela) : null } : {}),
    ...(body.comprovantePagamento !== undefined ? { comprovantePagamento: body.comprovantePagamento || null } : {}),
    ...(body.statusAprovacao !== undefined ? { statusAprovacao: body.statusAprovacao || 'Pendente' } : {}),
    ...(body.motivoNegacao !== undefined ? { motivoNegacao: body.motivoNegacao || null } : {}),
  };

  if (atualizacaoParcial) {
    const atualizada = await prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: dadosPagamento,
      include: INCLUDE_PRIVATIVO,
    });
    const impostoConfig = await prisma.impostoConfiguracao.findFirst();
    return formatarPasseioPrivativo(atualizada, impostoConfig);
  }

  if (!Array.isArray(body.passeioIds) || body.passeioIds.length === 0) {
    throw new Error('Selecione ao menos uma atração');
  }

  const adultos = parseNumero(body.quantidadeAdultos);
  const criancas = parseNumero(body.quantidadeCriancas);
  const idosos = parseNumero(body.quantidadeIdosos);

  const [, , , atualizada] = await prisma.$transaction([
    prisma.reservaPasseioItem.deleteMany({ where: { reservaId: reserva.id } }),
    prisma.reservaRestauranteItem.deleteMany({ where: { reservaId: reserva.id } }),
    prisma.reservaItinerarioItem.deleteMany({ where: { reservaId: reserva.id } }),
    prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: {
        dataHora: parseData(body.dataHora),
        descricao: body.descricao || null,
        statusPasseio: body.status || 'Planejado',
        observacoesPasseio: body.observacoes || null,
        categoriaVeiculoId: body.categoriaVeiculoId ? Number(body.categoriaVeiculoId) : null,
        guiaId: body.guiaId ? Number(body.guiaId) : null,
        guiaValorHorarioId: body.guiaValorHorarioId ? Number(body.guiaValorHorarioId) : null,
        tarifaId: body.tarifaId ? Number(body.tarifaId) : null,
        quantidadeAdultos: adultos,
        quantidadeCriancas: criancas,
        quantidadeIdosos: idosos,
        passageiros: Math.max(adultos + criancas + idosos, 1),
        // Embarque e desembarque
        guiaHorarioApresentacao: parseHorario(body.guiaHorarioApresentacao),
        localEmbarque: body.locaisEmbarque || null,
        localDesembarque: body.localDesembarque || null,
        observacoesEmbarque: body.observacoesEmbarque || null,
        ...dadosPagamento,
        passeioItens: {
          create: body.passeioIds.map((passeioId, indice) => ({
            passeioId: Number(passeioId),
            ordem: indice + 1,
          })),
        },
        restauranteItens: {
          create: (body.restauranteIds || []).map((restauranteId) => ({
            restauranteId: Number(restauranteId),
          })),
        },
        itinerarioItens: {
          create: (body.itinerarioIds || []).map((itinerarioId, indice) => ({
            itinerarioId: Number(itinerarioId),
            ordem: indice + 1,
          })),
        },
      },
      include: INCLUDE_PRIVATIVO,
    }),
  ]);

  const impostoConfig = await prisma.impostoConfiguracao.findFirst();
  return formatarPasseioPrivativo(atualizada, impostoConfig);
}

async function excluirPasseioPrivativo(id) {
  const reserva = await buscarPrivativoPorId(id);
  if (!reserva) throw new Error('Registro não encontrado');
  await prisma.reservaOperacional.delete({ where: { id: reserva.id } });
}

async function criarPasseioCompartilhado(body) {
  const {
    passageiroId, atracaoId, tarifaId, quantidadeAdultos, quantidadeCriancas, quantidadeIdosos,
    operadorId, formaPagamento, modalidadePagamento, dataPagamento, numeroParcelas,
    valorParcela, comprovantePagamento, statusAprovacao, motivoNegacao,
  } = body;

  const adultos = parseNumero(quantidadeAdultos);
  const criancas = parseNumero(quantidadeCriancas);
  const idosos = parseNumero(quantidadeIdosos);
  const valores = await calcularValoresCompartilhado(Number(atracaoId), Number(tarifaId), adultos, criancas, idosos);
  const codigo = await gerarCodigoUnico('PC');

  const reserva = await prisma.reservaOperacional.create({
    data: {
      codigo,
      status: 'requested',
      tipoServico: TIPO_COMPARTILHADO,
      origemReserva: 'website',
      passageiroId: Number(passageiroId),
      passageiros: Math.max(adultos + criancas + idosos, 1),
      atracaoId: Number(atracaoId),
      tarifaId: Number(tarifaId),
      quantidadeAdultos: adultos,
      quantidadeCriancas: criancas,
      quantidadeIdosos: idosos,
      operadorId: operadorId ? Number(operadorId) : null,
      formaPagamento: formaPagamento || null,
      modalidadePagamento: modalidadePagamento || null,
      dataPagamento: parseData(dataPagamento),
      numeroParcelas: numeroParcelas !== '' && numeroParcelas != null ? Number(numeroParcelas) : null,
      valorParcela: valorParcela !== '' && valorParcela != null ? Number(valorParcela) : null,
      comprovantePagamento: comprovantePagamento || null,
      statusAprovacao: statusAprovacao || 'Pendente',
      motivoNegacao: motivoNegacao || null,
      ...valores,
    },
    include: INCLUDE_COMPARTILHADO,
  });

  return formatarPasseioCompartilhado(reserva);
}

async function atualizarPasseioCompartilhado(id, body) {
  const reserva = await buscarCompartilhadoPorId(id);
  if (!reserva) throw new Error('Registro não encontrado');

  const atualizacaoParcial = body.atracaoId === undefined && body.tarifaId === undefined;

  const dadosPagamento = {
    ...(body.operadorId !== undefined ? { operadorId: body.operadorId ? Number(body.operadorId) : null } : {}),
    ...(body.formaPagamento !== undefined ? { formaPagamento: body.formaPagamento || null } : {}),
    ...(body.modalidadePagamento !== undefined ? { modalidadePagamento: body.modalidadePagamento || null } : {}),
    ...(body.dataPagamento !== undefined ? { dataPagamento: parseData(body.dataPagamento) } : {}),
    ...(body.numeroParcelas !== undefined ? { numeroParcelas: body.numeroParcelas !== '' && body.numeroParcelas != null ? Number(body.numeroParcelas) : null } : {}),
    ...(body.valorParcela !== undefined ? { valorParcela: body.valorParcela !== '' && body.valorParcela != null ? Number(body.valorParcela) : null } : {}),
    ...(body.comprovantePagamento !== undefined ? { comprovantePagamento: body.comprovantePagamento || null } : {}),
    ...(body.statusAprovacao !== undefined ? { statusAprovacao: body.statusAprovacao || 'Pendente' } : {}),
    ...(body.motivoNegacao !== undefined ? { motivoNegacao: body.motivoNegacao || null } : {}),
  };

  if (atualizacaoParcial) {
    const atualizada = await prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: dadosPagamento,
      include: INCLUDE_COMPARTILHADO,
    });
    return formatarPasseioCompartilhado(atualizada);
  }

  const adultos = parseNumero(body.quantidadeAdultos);
  const criancas = parseNumero(body.quantidadeCriancas);
  const idosos = parseNumero(body.quantidadeIdosos);
  const valores = await calcularValoresCompartilhado(Number(body.atracaoId), Number(body.tarifaId), adultos, criancas, idosos);

  const atualizada = await prisma.reservaOperacional.update({
    where: { id: reserva.id },
    data: {
      passageiroId: Number(body.passageiroId),
      atracaoId: Number(body.atracaoId),
      tarifaId: Number(body.tarifaId),
      quantidadeAdultos: adultos,
      quantidadeCriancas: criancas,
      quantidadeIdosos: idosos,
      passageiros: Math.max(adultos + criancas + idosos, 1),
      ...dadosPagamento,
      ...valores,
    },
    include: INCLUDE_COMPARTILHADO,
  });

  return formatarPasseioCompartilhado(atualizada);
}

async function excluirPasseioCompartilhado(id) {
  const reserva = await buscarCompartilhadoPorId(id);
  if (!reserva) throw new Error('Registro não encontrado');
  await prisma.reservaOperacional.delete({ where: { id: reserva.id } });
}

module.exports = {
  TIPO_PRIVATIVO,
  TIPO_COMPARTILHADO,
  listarPasseiosPrivativos,
  listarPasseiosCompartilhados,
  buscarPrivativoPorId,
  buscarCompartilhadoPorId,
  criarPasseioPrivativo,
  atualizarPasseioPrivativo,
  excluirPasseioPrivativo,
  criarPasseioCompartilhado,
  atualizarPasseioCompartilhado,
  excluirPasseioCompartilhado,
  formatarPasseioPrivativo,
  formatarPasseioCompartilhado,
};