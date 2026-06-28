/**
 * Seed de modelos de checklist para desenvolvimento.
 * Uso: node api/seed-checklists.js
 */
const prisma = require('./src/prismaClient');

const MODELOS = [
  {
    nome: 'Abertura de jornada',
    codigo: 'abertura_jornada',
    descricao: 'Checklist obrigatório ao iniciar o dia de trabalho.',
    categoria: 'fleet',
    timing: 'journey_start',
    obrigatorio: true,
    itens: [
      { rotulo: 'CNH e documentos do veículo em dia', tipoItem: 'ok_nok', posicao: 0 },
      { rotulo: 'Uniforme e apresentação pessoal adequados', tipoItem: 'ok_nok', posicao: 1 },
      { rotulo: 'Celular carregado e app funcionando', tipoItem: 'ok_nok', posicao: 2 },
      { rotulo: 'Quilometragem inicial do odômetro', tipoItem: 'numeric', posicao: 3 },
    ],
  },
  {
    nome: 'Encerramento de jornada',
    codigo: 'encerramento_jornada',
    descricao: 'Checklist ao finalizar o dia de trabalho.',
    categoria: 'fleet',
    timing: 'journey_end',
    obrigatorio: true,
    itens: [
      { rotulo: 'Veículo limpo e sem pertences do passageiro', tipoItem: 'ok_nok', posicao: 0 },
      { rotulo: 'Quilometragem final do odômetro', tipoItem: 'numeric', posicao: 1 },
      { rotulo: 'Abastecimento / nível de combustível registrado', tipoItem: 'text', posicao: 2 },
      { rotulo: 'Ocorrências do dia (se houver)', tipoItem: 'text', posicao: 3 },
    ],
  },
  {
    nome: 'Inspeção pré-viagem',
    codigo: 'pre_viagem',
    descricao: 'Obrigatório antes de iniciar cada corrida.',
    categoria: 'trip',
    timing: 'before_booking',
    obrigatorio: true,
    itens: [
      { rotulo: 'Pneus em bom estado', tipoItem: 'ok_nok', posicao: 0, exigeFotoSeFalha: true },
      { rotulo: 'Nível de combustível adequado', tipoItem: 'ok_nok', posicao: 1 },
      { rotulo: 'Ar-condicionado funcionando', tipoItem: 'ok_nok', posicao: 2 },
      { rotulo: 'Interior limpo e higienizado', tipoItem: 'ok_nok', posicao: 3 },
      { rotulo: 'Placa e adesivos da empresa visíveis', tipoItem: 'ok_nok', posicao: 4 },
    ],
  },
  {
    nome: 'Checklist pós-viagem',
    codigo: 'pos_viagem',
    descricao: 'Preencher após concluir a corrida.',
    categoria: 'trip',
    timing: 'after_booking',
    obrigatorio: true,
    itens: [
      { rotulo: 'Passageiro desembarcou com todos os pertences', tipoItem: 'ok_nok', posicao: 0 },
      { rotulo: 'Veículo inspecionado (porta-malas e bancos)', tipoItem: 'ok_nok', posicao: 1 },
      { rotulo: 'Ocorrências durante a corrida', tipoItem: 'text', posicao: 2 },
    ],
  },
  {
    nome: 'Inspeção semanal do veículo',
    codigo: 'inspecao_semanal',
    descricao: 'Inspeção periódica da frota (a cada 7 dias).',
    categoria: 'maintenance',
    timing: 'standalone',
    obrigatorio: false,
    frequenciaDias: 7,
    itens: [
      { rotulo: 'Óleo do motor no nível', tipoItem: 'ok_nok', posicao: 0 },
      { rotulo: 'Água do radiador', tipoItem: 'ok_nok', posicao: 1 },
      { rotulo: 'Luzes e setas funcionando', tipoItem: 'ok_nok', posicao: 2 },
      { rotulo: 'Estepe e macaco presentes', tipoItem: 'ok_nok', posicao: 3 },
      { rotulo: 'Foto do painel (hodômetro)', tipoItem: 'photo', posicao: 4 },
    ],
  },
  {
    nome: 'Checklist de manutenção preventiva',
    codigo: 'manutencao_preventiva',
    descricao: 'Avulso — registrar antes de levar à oficina.',
    categoria: 'maintenance',
    timing: 'standalone',
    obrigatorio: false,
    itens: [
      { rotulo: 'Descrição do serviço solicitado', tipoItem: 'text', posicao: 0 },
      { rotulo: 'Data prevista da manutenção', tipoItem: 'date', posicao: 1 },
      { rotulo: 'Quilometragem atual', tipoItem: 'numeric', posicao: 2 },
    ],
  },
];

function derivarBookingLink(timing, obrigatorio) {
  if (['before_booking', 'after_booking', 'journey_start', 'journey_end'].includes(timing)) {
    return obrigatorio ? 'mandatory' : 'optional';
  }
  return 'none';
}

async function upsertModelo(modelo) {
  const existente = await prisma.checklistTemplate.findUnique({
    where: { codigo: modelo.codigo },
  });

  const dados = {
    nome: modelo.nome,
    descricao: modelo.descricao,
    categoria: modelo.categoria,
    timing: modelo.timing,
    bookingLink: derivarBookingLink(modelo.timing, modelo.obrigatorio),
    obrigatorio: modelo.obrigatorio,
    frequenciaDias: modelo.timing === 'standalone' ? (modelo.frequenciaDias ?? null) : null,
    ativo: true,
  };

  if (existente) {
    return { acao: 'mantido', id: existente.id, codigo: existente.codigo };
  }

  const criado = await prisma.checklistTemplate.create({
    data: {
      codigo: modelo.codigo,
      ...dados,
      itens: { create: modelo.itens },
    },
    include: { itens: true },
  });
  return { acao: 'criado', id: criado.id, codigo: criado.codigo };
}

async function seedChecklists() {
  const resultados = [];
  for (const modelo of MODELOS) {
    resultados.push(await upsertModelo(modelo));
  }
  return resultados;
}

async function main() {
  const resultados = await seedChecklists();
  console.log('Checklists seed concluído:');
  resultados.forEach((r) => console.log(`  - ${r.codigo} (${r.acao}, id=${r.id})`));
}

module.exports = { seedChecklists, MODELOS };

if (require.main === module) {
  main()
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
