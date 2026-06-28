const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const { tipo } = req.query;

    const passeios = await prisma.passeio.findMany({
      where: {
        tipo: tipo || undefined,
      },
      orderBy: { id: 'desc' },
      include: {
        fornecedor: true,
        itinerarios: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
        // ✅ NOVO: inclui os itinerários do CadastroItinerario vinculados ao passeio
        passeioItinerarioItens: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
      },
    });

    res.json(passeios);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeios', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const passeio = await prisma.passeio.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        fornecedor: true,
        itinerarios: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
        // ✅ NOVO
        passeioItinerarioItens: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
      },
    });
    if (!passeio) return res.status(404).json({ erro: 'Passeio não encontrado' });
    res.json(passeio);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeio', detalhes: error.message });
  }
});

function paraBooleano(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valor === true || valor === 'true';
}

function montarDados(body) {
  const {
    nome, descricao, endereco, bairro, cidade, estado, cep, categoria, duracao,
    nivelDificuldade, capacidadeMaxima, incluiTransporte, incluiGuia,
    valorAdulto, valorCrianca, valorIdoso, fornecedorId, observacoes,
  } = body;
  return {
    nome, descricao, endereco, bairro, cidade, estado, cep, categoria,
    duracao: duracao !== undefined && duracao !== '' ? Number(duracao) : null,
    nivelDificuldade,
    capacidadeMaxima: capacidadeMaxima !== undefined && capacidadeMaxima !== '' ? Number(capacidadeMaxima) : null,
    incluiTransporte: paraBooleano(incluiTransporte, false),
    incluiGuia: paraBooleano(incluiGuia, false),
    valorAdulto: valorAdulto !== undefined && valorAdulto !== '' ? Number(valorAdulto) : 0,
    valorCrianca: valorCrianca !== undefined && valorCrianca !== '' ? Number(valorCrianca) : null,
    valorIdoso: valorIdoso !== undefined && valorIdoso !== '' ? Number(valorIdoso) : null,
    fornecedorId: fornecedorId ? Number(fornecedorId) : null,
    observacoes,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoPasseio = await prisma.passeio.create({ data: montarDados(req.body) });
    res.status(201).json(novoPasseio);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar passeio', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const passeioAtualizado = await prisma.passeio.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(passeioAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar passeio', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.passeio.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir passeio', detalhes: error.message });
  }
});

module.exports = router;