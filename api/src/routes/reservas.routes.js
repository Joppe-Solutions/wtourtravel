const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

const INCLUDE_COMPLETO = {
  roteiro: true,
  passageiro: true,
  vendedor: true,
  veiculo: true,
  atracoes: { include: { atracao: true } },
};

router.get('/', async (req, res) => {
  try {
    const reservas = await prisma.reserva.findMany({ orderBy: { id: 'desc' }, include: INCLUDE_COMPLETO });
    res.json(reservas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeios', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const reserva = await prisma.reserva.findUnique({ where: { id: Number(req.params.id) }, include: INCLUDE_COMPLETO });
    if (!reserva) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json(reserva);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeio', detalhes: error.message });
  }
});

// Monta os dados validando as regras específicas do Transfer
async function montarDados(body) {
  const {
    roteiroId, passageiroId, vendedorId, modalidade, origem, destino, veiculoId,
    totalPassageiros, quantidadeAdultos, quantidadeCriancas,
    faixaEtariaCriancasDe, faixaEtariaCriancasAte,
    quantidadeIdosos, faixaEtariaIdososDe, faixaEtariaIdososAte, formaPagamento,
  } = body;

  const dados = {
    roteiroId: Number(roteiroId),
    passageiroId: Number(passageiroId),
    vendedorId: Number(vendedorId),
    modalidade,
    quantidadeAdultos: quantidadeAdultos !== '' ? Number(quantidadeAdultos) : 0,
    quantidadeCriancas: quantidadeCriancas !== '' ? Number(quantidadeCriancas) : 0,
    faixaEtariaCriancasDe: faixaEtariaCriancasDe !== '' ? Number(faixaEtariaCriancasDe) : null,
    faixaEtariaCriancasAte: faixaEtariaCriancasAte !== '' ? Number(faixaEtariaCriancasAte) : null,
    quantidadeIdosos: quantidadeIdosos !== '' ? Number(quantidadeIdosos) : 0,
    faixaEtariaIdososDe: faixaEtariaIdososDe !== '' ? Number(faixaEtariaIdososDe) : null,
    faixaEtariaIdososAte: faixaEtariaIdososAte !== '' ? Number(faixaEtariaIdososAte) : null,
    formaPagamento,
    origem: null,
    destino: null,
    veiculoId: null,
    totalPassageiros: null,
    nacionalidadePassageiro: null,
    propriedadeVeiculo: null,
  };

  const passageiro = await prisma.passageiro.findUnique({ where: { id: dados.passageiroId } });
  if (passageiro) dados.nacionalidadePassageiro = passageiro.nacionalidade;

  if (modalidade === 'Transfer') {
    dados.origem = origem;
    dados.destino = destino;
    dados.veiculoId = veiculoId ? Number(veiculoId) : null;
    dados.totalPassageiros = totalPassageiros !== '' ? Number(totalPassageiros) : null;

    if (dados.veiculoId) {
      const veiculo = await prisma.veiculo.findUnique({ where: { id: dados.veiculoId } });
      if (veiculo) {
        dados.propriedadeVeiculo = veiculo.tipoPropriedade;
        if (dados.totalPassageiros && veiculo.capacidade && dados.totalPassageiros > veiculo.capacidade) {
          throw new Error(`O número de passageiros não está correto: o total informado (${dados.totalPassageiros}) é maior que a capacidade do veículo selecionado (${veiculo.capacidade} lugares).`);
        }
      }
    }

    const somaPessoas = dados.quantidadeAdultos + dados.quantidadeCriancas + dados.quantidadeIdosos;
    if (dados.totalPassageiros && somaPessoas > dados.totalPassageiros) {
      throw new Error(`O número de passageiros não está correto: a soma de adultos, crianças e idosos (${somaPessoas}) não pode ser maior que o total de passageiros informado (${dados.totalPassageiros}).`);
    }
  }

  return dados;
}

router.post('/', async (req, res) => {
  try {
    const { atracaoIds, modalidade } = req.body;

    if ((modalidade === 'Passeio' || modalidade === 'Atrações') && (!Array.isArray(atracaoIds) || atracaoIds.length === 0)) {
      return res.status(400).json({ erro: 'Selecione ao menos uma atração' });
    }

    const dados = await montarDados(req.body);

    const novaReserva = await prisma.reserva.create({
      data: {
        ...dados,
        atracoes: modalidade === 'Transfer' ? undefined : { create: (atracaoIds || []).map((atracaoId) => ({ atracaoId: Number(atracaoId) })) },
      },
      include: INCLUDE_COMPLETO,
    });

    res.status(201).json(novaReserva);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { atracaoIds, modalidade } = req.body;

    if ((modalidade === 'Passeio' || modalidade === 'Atrações') && (!Array.isArray(atracaoIds) || atracaoIds.length === 0)) {
      return res.status(400).json({ erro: 'Selecione ao menos uma atração' });
    }

    const dados = await montarDados(req.body);

    const [, reservaAtualizada] = await prisma.$transaction([
      prisma.reservaAtracao.deleteMany({ where: { reservaId: id } }),
      prisma.reserva.update({
        where: { id },
        data: {
          ...dados,
          atracoes: modalidade === 'Transfer' ? undefined : { create: (atracaoIds || []).map((atracaoId) => ({ atracaoId: Number(atracaoId) })) },
        },
        include: INCLUDE_COMPLETO,
      }),
    ]);

    res.json(reservaAtualizada);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.reserva.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir passeio', detalhes: error.message });
  }
});

module.exports = router;