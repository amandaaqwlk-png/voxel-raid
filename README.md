# Voxel Raid – Servidor online (salas x1)

## Rodar no seu PC (teste)
1. Instale o Node.js 18+ (nodejs.org)
2. Na pasta do projeto: `npm install` e depois `npm start`
3. Abra http://localhost:3000

## Colocar online (grátis) no Render.com
1. Crie um repositório no GitHub e envie estes arquivos
2. No render.com: New + > Web Service > escolha o repositório
3. Build Command: `npm install` | Start Command: `npm start` | Plano: Free
4. Quando terminar, abra o link `https://SEU-JOGO.onrender.com` e mande para seus amigos

Dentro do jogo: aba de amigos > **Criar sala** (mostra um código de 4 letras) > o amigo abre o mesmo link e usa **Entrar em sala**.
No plano grátis o servidor "dorme" após 15 min sem uso; o primeiro acesso pode levar ~1 minuto.
