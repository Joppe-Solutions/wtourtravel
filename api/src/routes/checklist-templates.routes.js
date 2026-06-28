const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const prisma = require('../prismaClient');
const { mapTemplate, INCLUDE_TEMPLATE } = require('../lib/checklist-serializers');

function derivarBookingLink(timing, obrigatorio = false) {
  if (timing === 'before_booking' || timing === 'after_booking') {
    return obrigatorio ? 'mandatory' : 'optional';
  }
  if (timing === 'journey_start' || timing === 'journey_end') {
    return obrigatorio ? 'mandatory' : 'optional';
  }
  return 'none';
}

function montarItens(body) {
  const raw = body.itens || body.checklist_template_items_attributes || [];
  return raw
    .filter((item) => !item._destroy)
    .map((item, index) => ({
      rotulo: (item.rotulo || item.label || '').trim(),
      tipoItem: item.tipoItem || item.item_type || 'ok_nok',
      posicao: item.posicao ?? item.position ?? index,
      exigeFotoSeFalha: item.exigeFotoSeFalha ?? item.requires_photo_on_fail ?? false,
    }))
    .filter((item) => item.rotulo);
}

router.get('/', async (req, res) => {
  try {
    const templates = await prisma.checklistTemplate.findMany({
      include: INCLUDE_TEMPLATE,
      orderBy: { id: 'desc' },
    });
    res.json(templates.map((t) => mapTemplate(t)));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar modelos de checklist', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const template = await prisma.checklistTemplate.findUnique({
      where: { id: Number(req.params.id) },
      include: INCLUDE_TEMPLATE,
    });
    if (!template) return res.status(404).json({ erro: 'Modelo não encontrado' });
    res.json(mapTemplate(template));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar modelo', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      nome, name, codigo, code, descricao, description, categoria, category,
      timing, obrigatorio, mandatory, frequenciaDias, frequency_days, ativo, status,
    } = req.body;

    const nomeFinal = (nome || name || '').trim();
    const codigoFinal = (codigo || code || '').trim().toLowerCase();
    const timingFinal = timing || 'standalone';
    const itens = montarItens(req.body);

    if (!nomeFinal || !codigoFinal) {
      return res.status(400).json({ erro: 'Nome e código são obrigatórios' });
    }
    if (itens.length === 0) {
      return res.status(400).json({ erro: 'Informe ao menos um item no checklist' });
    }

    const template = await prisma.checklistTemplate.create({
      data: {
        nome: nomeFinal,
        codigo: codigoFinal,
        descricao: descricao || description || null,
        categoria: categoria || category || 'maintenance',
        timing: timingFinal,
        bookingLink: derivarBookingLink(timingFinal, obrigatorio ?? mandatory ?? false),
        obrigatorio: obrigatorio ?? mandatory ?? false,
        frequenciaDias: timingFinal === 'standalone' ? (frequenciaDias ?? frequency_days ?? null) : null,
        ativo: ativo ?? status ?? true,
        itens: { create: itens },
      },
      include: INCLUDE_TEMPLATE,
    });

    res.status(201).json(mapTemplate(template));
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar modelo', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existente = await prisma.checklistTemplate.findUnique({ where: { id } });
    if (!existente) return res.status(404).json({ erro: 'Modelo não encontrado' });

    const {
      nome, name, codigo, code, descricao, description, categoria, category,
      timing, obrigatorio, mandatory, frequenciaDias, frequency_days, ativo, status,
    } = req.body;

    const timingFinal = timing ?? existente.timing;
    const dados = {
      nome: (nome || name || existente.nome).trim(),
      codigo: (codigo || code || existente.codigo).trim().toLowerCase(),
      descricao: descricao !== undefined ? (descricao || description || null) : existente.descricao,
      categoria: categoria || category || existente.categoria,
      timing: timingFinal,
      bookingLink: derivarBookingLink(timingFinal, obrigatorio ?? mandatory ?? existente.obrigatorio),
      obrigatorio: obrigatorio ?? mandatory ?? existente.obrigatorio,
      frequenciaDias: timingFinal === 'standalone'
        ? (frequenciaDias ?? frequency_days ?? existente.frequenciaDias)
        : null,
      ativo: ativo ?? status ?? existente.ativo,
    };

    const rawItens = req.body.itens || req.body.checklist_template_items_attributes;
    if (rawItens) {
      await prisma.checklistTemplateItem.deleteMany({ where: { templateId: id } });
      const itens = montarItens(req.body);
      if (itens.length === 0) {
        return res.status(400).json({ erro: 'Informe ao menos um item no checklist' });
      }
      dados.itens = { create: itens };
    }

    const template = await prisma.checklistTemplate.update({
      where: { id },
      data: dados,
      include: INCLUDE_TEMPLATE,
    });

    res.json(mapTemplate(template));
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar modelo', detalhes: error.message });
  }
});

module.exports = router;
