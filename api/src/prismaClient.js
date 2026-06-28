// prismaClient.js
// Cria UMA única instância do Prisma Client e a exporta.
// Assim, todas as rotas reutilizam a mesma conexão com o banco,
// em vez de abrir uma conexão nova a cada arquivo.

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
