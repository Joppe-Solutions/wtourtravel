const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const config = await prisma.impostoConfiguracao.findFirst();
    res.json(config || { valorImposto: null, valorMaquina: null, ativo: true });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar configuração de imposto', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { valorImposto, valorMaquina, ativo } = req.body;
    const dados = {
      valorImposto: valorImposto !== undefined && valorImposto !== '' ? Number(valorImposto) : null,
      valorMaquina: valorMaquina !== undefined && valorMaquina !== '' ? Number(valorMaquina) : null,
      ativo: ativo === undefined || ativo === '' ? true : (ativo === true || ativo === 'true'),
    };

    const existente = await prisma.impostoConfiguracao.findFirst();
    const resultado = existente
      ? await prisma.impostoConfiguracao.update({ where: { id: existente.id }, data: dados })
      : await prisma.impostoConfiguracao.create({ data: dados });

    res.json(resultado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao salvar configuração de imposto', detalhes: error.message });
  }
});

module.exports = router;