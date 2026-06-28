const express = require('express');
const router  = express.Router();
const prisma  = require('../prismaClient');

// Converte string/número para Decimal ou null
function toDecimalOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
}

// GET /api/cadastro-itinerarios
router.get('/', async (req, res) => {
  try {
    const lista = await prisma.cadastroItinerario.findMany({
      orderBy: { id: 'desc' },
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar itinerários', detalhes: error.message });
  }
});

// GET /api/cadastro-itinerarios/:id
router.get('/:id', async (req, res) => {
  try {
    const item = await prisma.cadastroItinerario.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!item) return res.status(404).json({ erro: 'Itinerário não encontrado' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar itinerário', detalhes: error.message });
  }
});

// POST /api/cadastro-itinerarios
router.post('/', async (req, res) => {
  try {
    const {
      nome,
      classificacao,
      descricao,
      status,
      valorAdultoBrasileiro,
      valorCriancaBrasileiro,
      valorIdosoBrasileiro,
      valorAdultoEstrangeiro,
      valorCriancaEstrangeiro,
      valorIdosoEstrangeiro,
    } = req.body;

    if (!nome || !String(nome).trim()) {
      return res.status(400).json({ erro: 'O campo nome é obrigatório.' });
    }

    const item = await prisma.cadastroItinerario.create({
      data: {
        nome:                   String(nome).trim(),
        classificacao:          classificacao || null,
        descricao:              descricao ? String(descricao).trim() : null,
        status:                 status || 'ativo',
        valorAdultoBrasileiro:  toDecimalOrNull(valorAdultoBrasileiro),
        valorCriancaBrasileiro: toDecimalOrNull(valorCriancaBrasileiro),
        valorIdosoBrasileiro:   toDecimalOrNull(valorIdosoBrasileiro),
        valorAdultoEstrangeiro: toDecimalOrNull(valorAdultoEstrangeiro),
        valorCriancaEstrangeiro:toDecimalOrNull(valorCriancaEstrangeiro),
        valorIdosoEstrangeiro:  toDecimalOrNull(valorIdosoEstrangeiro),
      },
    });
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

// PUT /api/cadastro-itinerarios/:id
router.put('/:id', async (req, res) => {
  try {
    const {
      nome,
      classificacao,
      descricao,
      status,
      valorAdultoBrasileiro,
      valorCriancaBrasileiro,
      valorIdosoBrasileiro,
      valorAdultoEstrangeiro,
      valorCriancaEstrangeiro,
      valorIdosoEstrangeiro,
    } = req.body;

    if (nome !== undefined && !String(nome).trim()) {
      return res.status(400).json({ erro: 'O campo nome não pode ser vazio.' });
    }

    const dados = {};
    if (nome          !== undefined) dados.nome          = String(nome).trim();
    if (classificacao !== undefined) dados.classificacao = classificacao || null;
    if (descricao     !== undefined) dados.descricao     = descricao ? String(descricao).trim() : null;
    if (status        !== undefined) dados.status        = status || 'ativo';

    // Campos de valor: aceita null explicitamente para "limpar" o valor
    if (valorAdultoBrasileiro   !== undefined) dados.valorAdultoBrasileiro   = toDecimalOrNull(valorAdultoBrasileiro);
    if (valorCriancaBrasileiro  !== undefined) dados.valorCriancaBrasileiro  = toDecimalOrNull(valorCriancaBrasileiro);
    if (valorIdosoBrasileiro    !== undefined) dados.valorIdosoBrasileiro    = toDecimalOrNull(valorIdosoBrasileiro);
    if (valorAdultoEstrangeiro  !== undefined) dados.valorAdultoEstrangeiro  = toDecimalOrNull(valorAdultoEstrangeiro);
    if (valorCriancaEstrangeiro !== undefined) dados.valorCriancaEstrangeiro = toDecimalOrNull(valorCriancaEstrangeiro);
    if (valorIdosoEstrangeiro   !== undefined) dados.valorIdosoEstrangeiro   = toDecimalOrNull(valorIdosoEstrangeiro);

    const item = await prisma.cadastroItinerario.update({
      where: { id: Number(req.params.id) },
      data: dados,
    });
    res.json(item);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

// DELETE /api/cadastro-itinerarios/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.cadastroItinerario.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

module.exports = router;