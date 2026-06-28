const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const prisma = require('../prismaClient');

function semSenha(usuario) {
  const { senhaHash, ...resto } = usuario;
  return resto;
}

router.get('/', async (req, res) => {
  try {
    const usuarios = await prisma.usuario.findMany({ orderBy: { id: 'desc' } });
    res.json(usuarios.map(semSenha));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar usuários', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: Number(req.params.id) } });
    if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado' });
    res.json(semSenha(usuario));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar usuário', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { nome, login, senha, email, funcionarioId, perfil, ativo } = req.body;
    if (!senha) return res.status(400).json({ erro: 'Senha é obrigatória' });

    const senhaHash = await bcrypt.hash(senha, 10);

    const novoUsuario = await prisma.usuario.create({
      data: {
        nome, login, senhaHash, email,
        funcionarioId: funcionarioId ? Number(funcionarioId) : null,
        perfil: perfil || 'Operador',
        ativo: ativo === undefined || ativo === '' ? true : (ativo === true || ativo === 'true'),
      },
    });

    res.status(201).json(semSenha(novoUsuario));
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar usuário', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nome, login, senha, email, funcionarioId, perfil, ativo } = req.body;

    const dados = {
      nome, login, email,
      funcionarioId: funcionarioId ? Number(funcionarioId) : null,
      perfil,
      ativo: ativo === true || ativo === 'true',
    };

    // só atualiza a senha se uma nova foi digitada
    if (senha) {
      dados.senhaHash = await bcrypt.hash(senha, 10);
    }

    const usuarioAtualizado = await prisma.usuario.update({
      where: { id: Number(req.params.id) },
      data: dados,
    });

    res.json(semSenha(usuarioAtualizado));
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar usuário', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.usuario.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir usuário', detalhes: error.message });
  }
});

module.exports = router;