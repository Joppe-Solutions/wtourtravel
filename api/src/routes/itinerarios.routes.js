const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const passeioService = require('../services/reservasPasseioService');

router.get('/', async (req, res) => {
  try {
    res.json(await passeioService.listarPasseiosPrivativos());
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeios privados', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const reserva = await passeioService.buscarPrivativoPorId(req.params.id);
    if (!reserva) return res.status(404).json({ erro: 'Registro não encontrado' });
    const impostoConfig = await prisma.impostoConfiguracao.findFirst();
    res.json(passeioService.formatarPasseioPrivativo(reserva, impostoConfig));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeio privado', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const registro = await passeioService.criarPasseioPrivativo(req.body);
    res.status(201).json(registro);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const registro = await passeioService.atualizarPasseioPrivativo(req.params.id, req.body);
    res.json(registro);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await passeioService.excluirPasseioPrivativo(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

module.exports = router;
