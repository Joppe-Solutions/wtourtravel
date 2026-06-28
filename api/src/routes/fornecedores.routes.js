const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const fornecedores = await prisma.fornecedor.findMany({ orderBy: { id: 'desc' } });
    res.json(fornecedores);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar fornecedores', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const fornecedor = await prisma.fornecedor.findUnique({ where: { id: Number(req.params.id) } });
    if (!fornecedor) return res.status(404).json({ erro: 'Fornecedor não encontrado' });
    res.json(fornecedor);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar fornecedor', detalhes: error.message });
  }
});

function montarDados(body) {
  const {
    razaoSocial, nomeFantasia, cpfCnpj, tipoPessoa, tipo, inscricaoEstadual, email, telefone,
    contatoNome, contatoTelefone, endereco, cep, cidade, estado, site, observacoes,
  } = body;
  return {
    razaoSocial, nomeFantasia, cpfCnpj,
    tipoPessoa: tipoPessoa || 'Jurídica',
    tipo, inscricaoEstadual, email, telefone,
    contatoNome, contatoTelefone, endereco, cep, cidade, estado, site, observacoes,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoFornecedor = await prisma.fornecedor.create({ data: montarDados(req.body) });
    res.status(201).json(novoFornecedor);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar fornecedor', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const fornecedorAtualizado = await prisma.fornecedor.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(fornecedorAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar fornecedor', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.fornecedor.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir fornecedor', detalhes: error.message });
  }
});

module.exports = router;