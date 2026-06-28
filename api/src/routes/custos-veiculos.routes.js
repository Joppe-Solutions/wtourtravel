const express = require('express');
const router  = express.Router();
const prisma  = require('../prismaClient');

// Converte o registro do banco para o formato consumido pelo frontend.
// - valor  : Decimal → string
// - data   : Date    → 'YYYY-MM-DD'
// - passeioId composto reconstruído para o select do frontend
function serializar(c) {
  let passeioId = '';
  if (c.passeioVinculoTipo === 'privativo'     && c.passeioVinculoId) passeioId = `priv-${c.passeioVinculoId}`;
  if (c.passeioVinculoTipo === 'compartilhado' && c.passeioVinculoId) passeioId = `comp-${c.passeioVinculoId}`;

  const v = c.veiculo;
  const partes = [v?.marca, v?.modelo].filter(Boolean).join(' ');
  const veiculoNome = partes ? `${partes} — ${v?.placa}` : (v?.placa || `Veículo #${c.veiculoId}`);

  return {
    id:                 c.id,
    veiculoId:          String(c.veiculoId),
    veiculoNome,
    passeioId,
    passeioCustom:      c.passeioCustom  || '',
    categoria:          c.categoria,
    valor:              c.valor?.toString() ?? '0',
    data:               c.data ? c.data.toISOString().slice(0, 10) : null,
    descricao:          c.descricao || '',
  };
}

// Monta os dados para create/update, validando e convertendo tipos.
function montarDados(body) {
  const { veiculoId, passeioId, passeioCustom, categoria, valor, data, descricao } = body;

  if (!veiculoId)                         throw new Error('Informe o veículo.');
  if (!categoria?.trim())                 throw new Error('Informe a categoria.');
  if (!valor || Number(valor) <= 0)       throw new Error('Informe um valor maior que zero.');
  if (!data)                              throw new Error('Informe a data.');

  let passeioVinculoTipo = null;
  let passeioVinculoId   = null;
  if (passeioId) {
    if (passeioId.startsWith('priv-')) {
      passeioVinculoTipo = 'privativo';
      passeioVinculoId   = parseInt(passeioId.replace('priv-', ''), 10);
    } else if (passeioId.startsWith('comp-')) {
      passeioVinculoTipo = 'compartilhado';
      passeioVinculoId   = parseInt(passeioId.replace('comp-', ''), 10);
    }
  }

  return {
    veiculoId:          Number(veiculoId),
    passeioVinculoTipo: passeioVinculoTipo,
    passeioVinculoId:   passeioVinculoId,
    passeioCustom:      passeioCustom?.trim() || null,
    categoria:          categoria.trim(),
    valor:              Number(valor),
    data:               new Date(data),
    descricao:          descricao?.trim() || null,
  };
}

const INCLUDE_VEICULO = { veiculo: { select: { id: true, placa: true, modelo: true, marca: true } } };

// GET /api/custos-veiculos?veiculoId=&categoria=&mes=YYYY-MM
router.get('/', async (req, res) => {
  try {
    const { veiculoId, categoria, mes } = req.query;
    const where = {};

    if (veiculoId) where.veiculoId = Number(veiculoId);
    if (categoria) where.categoria = categoria;
    if (mes) {
      const [ano, mesNum] = mes.split('-').map(Number);
      where.data = {
        gte: new Date(ano, mesNum - 1, 1),
        lt:  new Date(ano, mesNum, 1),
      };
    }

    const lista = await prisma.custoVeiculo.findMany({
      where,
      include: INCLUDE_VEICULO,
      orderBy: [{ data: 'desc' }, { id: 'desc' }],
    });

    res.json(lista.map(serializar));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar custos', detalhes: error.message });
  }
});

// GET /api/custos-veiculos/:id
router.get('/:id', async (req, res) => {
  try {
    const custo = await prisma.custoVeiculo.findUnique({
      where:   { id: Number(req.params.id) },
      include: INCLUDE_VEICULO,
    });
    if (!custo) return res.status(404).json({ erro: 'Custo não encontrado' });
    res.json(serializar(custo));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar custo', detalhes: error.message });
  }
});

// POST /api/custos-veiculos
router.post('/', async (req, res) => {
  try {
    const dados = montarDados(req.body);
    const novo  = await prisma.custoVeiculo.create({ data: dados, include: INCLUDE_VEICULO });
    res.status(201).json(serializar(novo));
  } catch (error) {
    res.status(400).json({ erro: error.message || 'Erro ao criar custo' });
  }
});

// PUT /api/custos-veiculos/:id
router.put('/:id', async (req, res) => {
  try {
    const dados      = montarDados(req.body);
    const atualizado = await prisma.custoVeiculo.update({
      where:   { id: Number(req.params.id) },
      data:    dados,
      include: INCLUDE_VEICULO,
    });
    res.json(serializar(atualizado));
  } catch (error) {
    res.status(400).json({ erro: error.message || 'Erro ao atualizar custo' });
  }
});

// DELETE /api/custos-veiculos/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.custoVeiculo.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir custo', detalhes: error.message });
  }
});

module.exports = router;
