const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const cargos = await prisma.cargo.findMany({ orderBy: { id: 'desc' } });
    res.json(cargos);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar cargos', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const cargo = await prisma.cargo.findUnique({ where: { id: Number(req.params.id) } });
    if (!cargo) return res.status(404).json({ erro: 'Cargo não encontrado' });
    res.json(cargo);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar cargo', detalhes: error.message });
  }
});

function montarDados(body) {
  const { nome, descricao, salarioBase, nivel } = body;
  return {
    nome,
    descricao,
    salarioBase: salarioBase !== undefined && salarioBase !== '' ? Number(salarioBase) : null,
    nivel,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoCargo = await prisma.cargo.create({ data: montarDados(req.body) });
    res.status(201).json(novoCargo);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar cargo', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const cargoAtualizado = await prisma.cargo.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(cargoAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar cargo', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.cargo.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir cargo', detalhes: error.message });
  }
});

module.exports = router;