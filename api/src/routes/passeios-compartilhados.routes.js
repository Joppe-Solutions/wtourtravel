const express = require('express');
const router = express.Router();
const passeioService = require('../services/reservasPasseioService');

router.get('/', async (req, res) => {
  try {
    res.json(await passeioService.listarPasseiosCompartilhados());
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeios compartilhados', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const reserva = await passeioService.buscarCompartilhadoPorId(req.params.id);
    if (!reserva) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json(passeioService.formatarPasseioCompartilhado(reserva));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passeio compartilhado', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const registro = await passeioService.criarPasseioCompartilhado(req.body);
    res.status(201).json(registro);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const registro = await passeioService.atualizarPasseioCompartilhado(req.params.id, req.body);
    res.json(registro);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await passeioService.excluirPasseioCompartilhado(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

module.exports = router;
