# Dockerfile da API
# Usa uma imagem própria com Node 22, totalmente isolada do Node
# instalado no servidor. Não interfere em nada que já esteja rodando ali.

FROM node:22-alpine

WORKDIR /app

# Copia primeiro só os arquivos de dependência (melhora o cache do Docker:
# só reinstala os pacotes se o package.json mudar)
COPY package*.json ./
RUN apk add --no-cache openssl
RUN npm install

# Copia o restante do código da API
COPY . .

# Gera o Prisma Client já dentro da imagem
RUN npx prisma generate

EXPOSE 3001

# Inicia a API (nodemon, para reiniciar automaticamente em caso de alterações)
CMD ["npm", "run", "dev"]
