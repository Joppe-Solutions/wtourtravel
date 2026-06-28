const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const prisma = require('../prismaClient');
const {
  listDisponibilidadesMotorista,
  upsertDisponibilidade,
  deleteDisponibilidade,
  listarMotoristasDisponiveis,
  listShiftsForApi,
} = require('../lib/driver-availability');

router.get('/turnos', (_req, res) => {
  res.json(listShiftsForApi());
});

router.get('/disponiveis', async (req, res) => {
  try {
    const { data, hora, reserva_id: reservaId } = req.query;
    const lista = await listarMotoristasDisponiveis({ data, hora, reservaId });
    res.json(lista);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.get('/:id/disponibilidades', async (req, res) => {
  try {
    const motoristaId = Number(req.params.id);
    if (!Number.isFinite(motoristaId)) {
      return res.status(400).json({ erro: 'ID do motorista inválido.' });
    }

    const { from, to } = req.query;
    const lista = await listDisponibilidadesMotorista(motoristaId, from, to);
    res.json(lista);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.put('/:id/disponibilidades', async (req, res) => {
  try {
    const motoristaId = Number(req.params.id);
    if (!Number.isFinite(motoristaId)) {
      return res.status(400).json({ erro: 'ID do motorista inválido.' });
    }

    const salvo = await upsertDisponibilidade(motoristaId, req.body);
    res.json(salvo);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.delete('/:id/disponibilidades/:data', async (req, res) => {
  try {
    const motoristaId = Number(req.params.id);
    await deleteDisponibilidade(motoristaId, req.params.data);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const motoristas = await prisma.motorista.findMany({ orderBy: { id: 'desc' } });
    res.json(motoristas.map(({ senhaHash, ...m }) => m));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar motoristas', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(404).json({ erro: 'Motorista não encontrado' });
    }
    const motorista = await prisma.motorista.findUnique({ where: { id } });
    if (!motorista) return res.status(404).json({ erro: 'Motorista não encontrado' });
    const { senhaHash, ...safe } = motorista;
    res.json(safe);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar motorista', detalhes: error.message });
  }
});

function paraBooleano(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valor === true || valor === 'true';
}

function montarDados(body) {
  const {
    nome, cnh, categoriaCnh, cnhValidade, cpf, dataNascimento, telefone, email,
    endereco, anosExperiencia, veiculoProprio, observacoes,
    codigoAcesso, appAtivo, senhaApp,
    tipoMotorista, statusCadastro,
    bancoCodigo, bancoNome, agencia, agenciaDigito,
    conta, contaDigito, tipoConta,
    pixChave, pixTipo,
    favorecidoNome, favorecidoCpfCnpj,
  } = body;
  const dados = {
    nome, cnh, categoriaCnh,
    cnhValidade: cnhValidade ? new Date(cnhValidade) : null,
    cpf,
    dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
    telefone, email, endereco,
    anosExperiencia: anosExperiencia !== undefined && anosExperiencia !== '' ? Number(anosExperiencia) : null,
    veiculoProprio: paraBooleano(veiculoProprio, false),
    tipoMotorista: tipoMotorista || null,
    statusCadastro: statusCadastro || 'Em Análise',
    observacoes,
    bancoCodigo: bancoCodigo || null,
    bancoNome: bancoNome || null,
    agencia: agencia || null,
    agenciaDigito: agenciaDigito || null,
    conta: conta || null,
    contaDigito: contaDigito || null,
    tipoConta: tipoConta || null,
    pixChave: pixChave || null,
    pixTipo: pixTipo || null,
    favorecidoNome: favorecidoNome || null,
    favorecidoCpfCnpj: favorecidoCpfCnpj || null,
  };
  if (codigoAcesso !== undefined) {
    dados.codigoAcesso = codigoAcesso ? String(codigoAcesso).trim().toUpperCase() : null;
  }
  if (appAtivo !== undefined) {
    dados.appAtivo = paraBooleano(appAtivo, false);
  }
  return { dados, senhaApp };
}

async function aplicarSenhaApp(motoristaId, senhaApp) {
  if (!senhaApp) return;
  const senhaHash = await bcrypt.hash(String(senhaApp), 10);
  await prisma.motorista.update({ where: { id: motoristaId }, data: { senhaHash } });
}

router.post('/', async (req, res) => {
  try {
    const { dados, senhaApp } = montarDados(req.body);
    const novoMotorista = await prisma.motorista.create({ data: dados });
    await aplicarSenhaApp(novoMotorista.id, senhaApp);
    const completo = await prisma.motorista.findUnique({ where: { id: novoMotorista.id } });
    const { senhaHash, ...safe } = completo;
    res.status(201).json(safe);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar motorista', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { dados, senhaApp } = montarDados(req.body);
    const motoristaAtualizado = await prisma.motorista.update({
      where: { id: Number(req.params.id) },
      data: dados,
    });
    await aplicarSenhaApp(motoristaAtualizado.id, senhaApp);
    const completo = await prisma.motorista.findUnique({ where: { id: motoristaAtualizado.id } });
    const { senhaHash, ...safe } = completo;
    res.json(safe);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar motorista', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.motorista.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir motorista', detalhes: error.message });
  }
});

module.exports = router;