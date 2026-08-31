# Dashboard Multi-tenant & Hub de Projetos

Este projeto inclui um Hub Completo com opções de visualização em Grid e Modo TV (slides), ideal para monitoramento de KPIs corporativos.

## Funcionalidades do Hub

- **Back-end Serverless:** Criado com Netlify Functions (rodando nativamente no Netlify sem servidor extra).
- **Modo Grade:** Visualização clássica de cards para navegadores desktop regulares.
- **Modo TV (Slides):** Apresentação automática, focando na exibição de dados para grandes monitores 4K. Inclui atalhos de teclado (Espaço, Setas, ESC), gráficos Recharts e auto-ocultação do cursor do mouse após inatividade.

## Como Executar Localmente

```bash
npm install
npm run dev
```

> **Nota para execução local:** Por padrão, o Vite local do ambiente React não processa as requisições das Netlify Functions nativamente. Para garantir a transparência no desenvolvimento local, o cliente da API (\`src/services/api.ts\`) já possui um "fallback" de dados mock que intercepta as chamadas locais caso não encontre as Netlify Functions executando.

O painel de Hub pode ser acessado no menu sob **"Hub de Projetos"**.

## Deploy no Netlify & Integração GitHub

1. Faça o commit e push do seu código para um repositório no **GitHub**.
2. Acesse o **Netlify** (app.netlify.com) e conecte sua conta do GitHub.
3. Clique em **"Add new site"** -> **"Import an existing project"**.
4. Selecione o repositório github que contém o projeto.
5. As configurações de Build (Build command \`npm run build\` e Publish directory \`dist\`) já serão preenchidas automaticamente pelas instruções no \`netlify.toml\` incluído na raiz.
6. Vá nas **Environment Variables** (Configurações do Site > Environment Variables) no painel do Netlify e adicione:
   - \`HUB_API_KEY\`: (Ex: \`minha-chave-secreta-123\`). Esta variável protege os endpoints do Hub de serem acessados sem permissão.
7. Clique em **Deploy Site**.

*Pronto! As Netlify Functions subirão automaticamente nas rotas corretas baseando-se na pasta \`netlify/functions/\`*.

## Testando sua API no Deploy

Você pode testar seus novos links das Netlify Functions pós-deploy ou através do CLI \`netlify dev\` usando o cURL (Substitua SITEDOMAIN pelo link fornecido pelo Netlify):

```bash
# Testar a lista de projetos:
curl -H "x-api-key: minha-chave-secreta-123" https://SITEDOMAIN.netlify.app/.netlify/functions/projetos

# Testar as métricas de um projeto:
curl -H "x-api-key: minha-chave-secreta-123" https://SITEDOMAIN.netlify.app/.netlify/functions/metricas/p1
```
