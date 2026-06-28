# Dockerfile do front-end
# Usa Node 22 isolado em container, só para rodar o servidor de
# desenvolvimento do Vite. Não interfere no Node do servidor.

FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5173

# "--host 0.0.0.0" é essencial: sem isso, o Vite só aceita conexões
# de dentro do próprio container, e o navegador não conseguiria acessar
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
