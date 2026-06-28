const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const restaurantes = await prisma.restauranteBar.findMany({ orderBy: { id: 'desc' } });
    res.json(restaurantes);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar restaurantes/bares', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const restaurante = await prisma.restauranteBar.findUnique({ where: { id: Number(req.params.id) } });
    if (!restaurante) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json(restaurante);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar restaurante/bar', detalhes: error.message });
  }
});

function paraBooleano(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valor === true || valor === 'true';
}

function montarDados(body) {
  const {
    nome, tipo, endereco, bairro, cidade, estado, cep,
    telefone, email, valorAdulto, valorCrianca, valorIdoso,
    capacidade, tipoCozinha, horarioFuncionamento, observacoes,
    ativo,
  } = body;

  return {
    nome, tipo, endereco, bairro, cidade, estado, cep, telefone, email,
    valorAdulto:  valorAdulto  !== undefined && valorAdulto  !== '' ? Number(valorAdulto)  : null,
    valorCrianca: valorCrianca !== undefined && valorCrianca !== '' ? Number(valorCrianca) : null,
    valorIdoso:   valorIdoso   !== undefined && valorIdoso   !== '' ? Number(valorIdoso)   : null,
    capacidade:   capacidade   !== undefined && capacidade   !== '' ? Number(capacidade)   : null,
    tipoCozinha, horarioFuncionamento, observacoes,
    ativo: paraBooleano(ativo, true),
  };
}

router.post('/', async (req, res) => {
  try {
    const novo = await prisma.restauranteBar.create({ data: montarDados(req.body) });
    res.status(201).json(novo);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar restaurante/bar', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const atualizado = await prisma.restauranteBar.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(atualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar restaurante/bar', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.restauranteBar.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir restaurante/bar', detalhes: error.message });
  }
});

module.exports = router;
