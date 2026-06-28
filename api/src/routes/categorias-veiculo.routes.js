const express = require('express');
const router  = express.Router();
const prisma  = require('../prismaClient');

// Inclui os valores por horário em todas as consultas, ordenados por horas crescentes
const INCLUDE_VALORES = { valoresHorario: { orderBy: { horas: 'asc' } } };

// ── GET / ──────────────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const categorias = await prisma.categoriaVeiculo.findMany({
      orderBy: { id: 'desc' },
      include: INCLUDE_VALORES,
    });
    res.json(categorias);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar categorias de veículo', detalhes: error.message });
  }
});

// ── GET /:id ───────────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const categoria = await prisma.categoriaVeiculo.findUnique({
      where:   { id: Number(req.params.id) },
      include: INCLUDE_VALORES,
    });
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada' });
    res.json(categoria);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar categoria', detalhes: error.message });
  }
});

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Monta os campos escalares da categoria (sem os valores-horário). */
function montarDados(body) {
  const { nome } = body;
  return { nome };
}

/**
 * Normaliza o array de valores-horário recebido do frontend.
 * - Se o item tiver `id`, é um registro existente no banco → será atualizado.
 * - Se não tiver `id`, é um novo registro → será criado.
 */
function montarValoresHorario(valoresHorario) {
  if (!Array.isArray(valoresHorario)) return [];
  return valoresHorario.map((v) => ({
    id:    v.id != null ? Number(v.id) : undefined,
    horas: Number(v.horas),
    valor: Number(v.valor),
  }));
}

// ── POST / ────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const nova = await prisma.categoriaVeiculo.create({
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
    res.status(201).json(nova);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar categoria', detalhes: error.message });
  }
});

// ── PUT /:id ───────────────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  const id     = Number(req.params.id);
  const valores = montarValoresHorario(req.body.valoresHorario);

  const paraAtualizar  = valores.filter((v) => v.id !== undefined);
  const paraCriar      = valores.filter((v) => v.id === undefined);
  const idsParaManter  = paraAtualizar.map((v) => v.id);

  try {
    await prisma.$transaction([
      // 1. Atualiza os campos escalares da categoria
      prisma.categoriaVeiculo.update({
        where: { id },
        data:  montarDados(req.body),
      }),

      // 2. Remove valores-horário que não vieram no payload
      prisma.categoriaVeiculoValorHorario.deleteMany({
        where: {
          categoriaId: id,
          ...(idsParaManter.length ? { id: { notIn: idsParaManter } } : {}),
        },
      }),

      // 3. Atualiza os valores-horário existentes (um por um)
      ...paraAtualizar.map((v) =>
        prisma.categoriaVeiculoValorHorario.update({
          where: { id: v.id },
          data:  { horas: v.horas, valor: v.valor },
        })
      ),

      // 4. Cria os novos valores-horário
      ...paraCriar.map((v) =>
        prisma.categoriaVeiculoValorHorario.create({
          data: { categoriaId: id, horas: v.horas, valor: v.valor },
        })
      ),
    ]);

    // Retorna a categoria atualizada com os valores populados
    const atualizada = await prisma.categoriaVeiculo.findUnique({
      where:   { id },
      include: INCLUDE_VALORES,
    });
    res.json(atualizada);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar categoria', detalhes: error.message });
  }
});

// ── DELETE /:id ────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await prisma.categoriaVeiculo.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir categoria', detalhes: error.message });
  }
});

module.exports = router;