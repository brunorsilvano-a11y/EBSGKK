# Portal EB

Projeto independente para a comunidade Exército Brasileiro no Roblox.

## Rodar localmente
1. Instale Node.js 20 ou superior.
2. Na pasta do projeto, execute `npm install`.
3. Copie `.env.example` para `.env`.
4. Para teste local, mantenha `NODE_ENV=development`, `BASE_URL=http://localhost:3000` e `REDIS_URL` vazio.
5. Execute `npm start`.
6. Acesse http://localhost:3000.

## Integração Roblox
A conexão OAuth precisa de um aplicativo Roblox OAuth configurado e das variáveis `ROBLOX_CLIENT_ID`, `ROBLOX_CLIENT_SECRET` e `ROBLOX_REDIRECT_URI`. Nunca publique o Client Secret.

O OAuth identifica a conta autorizada. Não altera automaticamente cargos do grupo Roblox nem cargos do Discord.

## Produção
Configure HTTPS, `NODE_ENV=production`, `BASE_URL`, `SESSION_SECRET` aleatório e um Redis gerenciado. Configure também as credenciais OAuth e a URL de callback correspondente. Não publique o site antes de testar a autenticação e revisar as permissões.

## Recursos ainda não ativados
O painel de promoções está intencionalmente desativado até existir banco de dados persistente e verificação de permissões administrativas no servidor.
