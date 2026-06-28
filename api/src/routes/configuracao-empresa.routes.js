const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

const PADROES = {
  corPrimaria: '#4f46e5',
  corSecundaria: '#312e81',
  tema: 'light',
  nomeEmpresa: 'Sistema de Cadastro',
};

function serializar(config) {
  if (!config) return null;
  return {
    id: config.id,
    nomeEmpresa: config.nomeEmpresa,
    cnpj: config.cnpj,
    email: config.email,
    telefone: config.telefone,
    endereco: config.endereco,
    corPrimaria: config.corPrimaria || PADROES.corPrimaria,
    corSecundaria: config.corSecundaria || PADROES.corSecundaria,
    tema: config.tema || PADROES.tema,
    logoData: config.logoData,
    faviconData: config.faviconData,
    atualizadoEm: config.atualizadoEm,
  };
}

function serializarBranding(config) {
  const base = serializar(config);
  if (!base) {
    return { ...PADROES, logoData: null, faviconData: null };
  }
  return {
    nomeEmpresa: base.nomeEmpresa || PADROES.nomeEmpresa,
    cnpj: base.cnpj,
    email: base.email,
    telefone: base.telefone,
    endereco: base.endereco,
    corPrimaria: base.corPrimaria,
    corSecundaria: base.corSecundaria,
    tema: base.tema,
    logoData: base.logoData,
    faviconData: base.faviconData,
  };
}

async function obterOuCriar() {
  let config = await prisma.configuracaoEmpresa.findFirst();
  if (!config) {
    config = await prisma.configuracaoEmpresa.create({
      data: { nomeEmpresa: PADROES.nomeEmpresa },
    });
  }
  return config;
}

async function getBranding(req, res) {
  try {
    const config = await obterOuCriar();
    res.json(serializarBranding(config));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar branding da empresa', detalhes: error.message });
  }
}

router.get('/', async (req, res) => {
  try {
    const config = await obterOuCriar();
    res.json(serializar(config));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar configuração da empresa', detalhes: error.message });
  }
});

router.put('/', async (req, res) => {
  try {
    const {
      nomeEmpresa, cnpj, email, telefone, endereco,
      corPrimaria, corSecundaria, tema, logoData, faviconData,
    } = req.body;

    const existente = await obterOuCriar();
    const dados = {};

    if (nomeEmpresa !== undefined) dados.nomeEmpresa = nomeEmpresa?.trim() || null;
    if (cnpj !== undefined) dados.cnpj = cnpj?.trim() || null;
    if (email !== undefined) dados.email = email?.trim() || null;
    if (telefone !== undefined) dados.telefone = telefone?.trim() || null;
    if (endereco !== undefined) dados.endereco = endereco?.trim() || null;
    if (corPrimaria !== undefined) dados.corPrimaria = corPrimaria?.trim() || PADROES.corPrimaria;
    if (corSecundaria !== undefined) dados.corSecundaria = corSecundaria?.trim() || PADROES.corSecundaria;
    if (tema !== undefined) dados.tema = tema === 'dark' ? 'dark' : 'light';
    if (logoData !== undefined) dados.logoData = logoData || null;
    if (faviconData !== undefined) dados.faviconData = faviconData || null;

    const resultado = await prisma.configuracaoEmpresa.update({
      where: { id: existente.id },
      data: dados,
    });

    res.json(serializar(resultado));
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao salvar configuração da empresa', detalhes: error.message });
  }
});

module.exports = { router, getBranding, serializarBranding };
