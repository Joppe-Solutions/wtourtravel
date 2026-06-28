const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

const INCLUDE_VALORES = { valoresHorario: { orderBy: { horas: 'asc' } } };

router.get('/', async (req, res) => {
  try {
    const guias = await prisma.guia.findMany({
      orderBy: { id: 'desc' },
      include: INCLUDE_VALORES,
    });
    res.json(guias);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar guias', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const guia = await prisma.guia.findUnique({
      where: { id: Number(req.params.id) },
      include: INCLUDE_VALORES,
    });
    if (!guia) return res.status(404).json({ erro: 'Guia não encontrado' });
    res.json(guia);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar guia', detalhes: error.message });
  }
});

function paraBooleano(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valor === true || valor === 'true';
}

function montarDados(body) {
  const {
    nome, email, telefone, telefone2, cpf, experiencia, idiomas, especialidade, diferencial,
    disponibilidade, cidadeAtuacao, origem, avaliacao, bio, ativo,
    bancoCodigo, bancoNome, agencia, agenciaDigito,
    conta, contaDigito, tipoConta,
    pixChave, pixTipo,
    favorecidoNome, favorecidoCpfCnpj,
  } = body;

  return {
    nome, email, telefone, telefone2, cpf, experiencia, idiomas, especialidade, diferencial,
    disponibilidade, cidadeAtuacao, origem,
    avaliacao: avaliacao !== undefined && avaliacao !== '' ? Number(avaliacao) : null,
    bio,
    ativo: paraBooleano(ativo, true),
    bancoCodigo:       bancoCodigo       || null,
    bancoNome:         bancoNome         || null,
    agencia:           agencia           || null,
    agenciaDigito:     agenciaDigito     || null,
    conta:             conta             || null,
    contaDigito:       contaDigito       || null,
    tipoConta:         tipoConta         || null,
    pixChave:          pixChave          || null,
    pixTipo:           pixTipo           || null,
    favorecidoNome:    favorecidoNome    || null,
    favorecidoCpfCnpj: favorecidoCpfCnpj || null,
  };
}

function montarValoresHorario(valoresHorario) {
  if (!Array.isArray(valoresHorario)) return [];
  return valoresHorario.map((v) => ({
    id:    v.id != null ? Number(v.id) : undefined,
    horas: Number(v.horas),
    valor: Number(v.valor),
  }));
}

router.post('/', async (req, res) => {
  try {
    const novoGuia = await prisma.guia.create({
      data: {
        ...montarDados(req.body),
        valoresHorario: {
          create: montarValoresHorario(req.body.valoresHorario).map((v) => ({
            horas: v.horas,
            valor: v.valor,
          })),
        },
      },
      include: INCLUDE_VALORES,
    });
    res.status(201).json(novoGuia);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar guia', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const valores = montarValoresHorario(req.body.valoresHorario);

  const paraAtualizar = valores.filter((v) => v.id !== undefined);
  const paraCriar     = valores.filter((v) => v.id === undefined);
  const idsParaManter = paraAtualizar.map((v) => v.id);

  try {
    await prisma.$transaction([
      // 1. Atualiza os campos do guia
      prisma.guia.update({
        where: { id },
        data: montarDados(req.body),
      }),

      // 2. Remove os valores-horário que não vieram no payload
      prisma.guiaValorHorario.deleteMany({
        where: {
          guiaId: id,
          ...(idsParaManter.length ? { id: { notIn: idsParaManter } } : {}),
        },
      }),

      // 3. Atualiza os valores-horário existentes (um por um)
      ...paraAtualizar.map((v) =>
        prisma.guiaValorHorario.update({
          where: { id: v.id },
          data: { horas: v.horas, valor: v.valor },
        })
      ),

      // 4. Cria os novos valores-horário
      ...paraCriar.map((v) =>
        prisma.guiaValorHorario.create({
          data: { guiaId: id, horas: v.horas, valor: v.valor },
        })
      ),
    ]);

    // Retorna o guia atualizado com os valores populados
    const guiaAtualizado = await prisma.guia.findUnique({
      where: { id },
      include: INCLUDE_VALORES,
    });

    res.json(guiaAtualizado);
  } catch (error) {
    if (error.code === 'P2003') {
      return res.status(409).json({
        erro: 'Não foi possível excluir alguns valores de horário',
        detalhes: 'Há registros vinculados (ex.: reservas). Remova os vínculos antes de excluir.',
      });
    }
    res.status(400).json({ erro: 'Erro ao atualizar guia', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.guia.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir guia', detalhes: error.message });
  }
});

module.exports = router;
