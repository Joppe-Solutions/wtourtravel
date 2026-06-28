const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const funcionarios = await prisma.funcionario.findMany({
      orderBy: { id: 'desc' },
      include: { cargo: true },
    });
    res.json(funcionarios);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar funcionários', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const funcionario = await prisma.funcionario.findUnique({
      where: { id: Number(req.params.id) },
      include: { cargo: true },
    });
    if (!funcionario) return res.status(404).json({ erro: 'Funcionário não encontrado' });
    res.json(funcionario);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar funcionário', detalhes: error.message });
  }
});

function montarDados(body) {
  const {
    nome, cpf, email, telefone, dataNascimento, dataAdmissao,
    cargoId, salario, status, endereco,
    tipoContratacao, salarioMensal, valorDiaria, ctps, serieCTPS, pis,
  } = body;

  return {
    nome, cpf, email, telefone,
    dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
    dataAdmissao:   new Date(dataAdmissao),
    cargoId:        cargoId  ? Number(cargoId)  : null,
    salario:        salario  !== undefined && salario  !== '' ? Number(salario)  : null,
    status:         status   || 'Ativo',
    endereco,
    tipoContratacao: tipoContratacao || null,
    salarioMensal:   salarioMensal !== undefined && salarioMensal !== '' ? Number(salarioMensal) : null,
    valorDiaria:     valorDiaria   !== undefined && valorDiaria   !== '' ? Number(valorDiaria)   : null,
    ctps:            ctps      || null,
    serieCTPS:       serieCTPS || null,
    pis:             pis       || null,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoFuncionario = await prisma.funcionario.create({ data: montarDados(req.body) });
    res.status(201).json(novoFuncionario);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar funcionário', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const funcionarioAtualizado = await prisma.funcionario.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(funcionarioAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar funcionário', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.funcionario.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir funcionário', detalhes: error.message });
  }
});

module.exports = router;
