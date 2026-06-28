const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prismaClient');
const autenticar = require('../middleware/auth');

router.post('/login', async (req, res) => {
  try {
    const { login, senha } = req.body;

    const usuario = await prisma.usuario.findUnique({ where: { login } });
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ erro: 'Login ou senha inválidos' });
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaCorreta) {
      return res.status(401).json({ erro: 'Login ou senha inválidos' });
    }

    const token = jwt.sign(
      { id: usuario.id, login: usuario.login, nome: usuario.nome, perfil: usuario.perfil },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, usuario: { id: usuario.id, nome: usuario.nome, login: usuario.login, perfil: usuario.perfil } });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao realizar login', detalhes: error.message });
  }
});

router.get('/me', autenticar, async (req, res) => {
  res.json({ usuario: req.usuario });
});

// POST /api/auth/esqueci-senha -> gera um token de redefinição
router.post('/esqueci-senha', async (req, res) => {
  try {
    const { email } = req.body;
    const usuario = await prisma.usuario.findUnique({ where: { email } });

    if (usuario) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiraEm = new Date(Date.now() + 60 * 60 * 1000); // expira em 1 hora

      await prisma.redefinicaoSenha.create({ data: { usuarioId: usuario.id, token, expiraEm } });

      // IMPORTANTE: ainda não há um serviço de e-mail configurado neste projeto.
      // Por enquanto, o token aparece aqui no log do servidor — quando integrar
      // um serviço de e-mail real (ex: nodemailer + SMTP), troque este console.log
      // pelo envio do e-mail com o link/token para o usuário.
      console.log(`[Redefinição de senha] usuário "${usuario.login}" (${email}) — token: ${token}`);
    }

    // Mensagem sempre genérica, para não revelar quais e-mails existem no sistema
    res.json({ mensagem: 'Se o e-mail informado estiver cadastrado, uma solicitação de redefinição foi registrada.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao processar solicitação', detalhes: error.message });
  }
});

// POST /api/auth/redefinir-senha -> usa o token para definir uma nova senha
router.post('/redefinir-senha', async (req, res) => {
  try {
    const { token, novaSenha } = req.body;

    const redefinicao = await prisma.redefinicaoSenha.findUnique({ where: { token } });
    if (!redefinicao || redefinicao.usado || redefinicao.expiraEm < new Date()) {
      return res.status(400).json({ erro: 'Token inválido ou expirado. Solicite uma nova redefinição.' });
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);

    await prisma.usuario.update({ where: { id: redefinicao.usuarioId }, data: { senhaHash } });
    await prisma.redefinicaoSenha.update({ where: { id: redefinicao.id }, data: { usado: true } });

    res.json({ mensagem: 'Senha redefinida com sucesso.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao redefinir senha', detalhes: error.message });
  }
});

module.exports = router;