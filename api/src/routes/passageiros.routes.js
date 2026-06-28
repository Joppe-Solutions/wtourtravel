const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const passageiros = await prisma.passageiro.findMany({ orderBy: { id: 'desc' } });
    res.json(passageiros);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passageiros', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const passageiro = await prisma.passageiro.findUnique({ where: { id: Number(req.params.id) } });
    if (!passageiro) return res.status(404).json({ erro: 'Passageiro não encontrado' });
    res.json(passageiro);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar passageiro', detalhes: error.message });
  }
});

// Monta o objeto de dados a partir do corpo da requisição (reaproveitado no criar e no atualizar)
function montarDados(body) {
  const {
    nome, email, telefone, cpf, rg, genero, nacionalidade, idioma, dataNascimento,
    endereco, cep, cidade, estado, contatoEmergenciaNome, contatoEmergenciaTelefone, observacoes,
  } = body;
  return {
    nome, email, telefone, cpf, rg, genero, nacionalidade, idioma,
    dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
    endereco, cep, cidade, estado,
    contatoEmergenciaNome, contatoEmergenciaTelefone, observacoes,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoPassageiro = await prisma.passageiro.create({ data: montarDados(req.body) });
    res.status(201).json(novoPassageiro);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar passageiro', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const passageiroAtualizado = await prisma.passageiro.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(passageiroAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar passageiro', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.passageiro.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir passageiro', detalhes: error.message });
  }
});

module.exports = router;