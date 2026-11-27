# Exército de Bots: notas da semana

Portal público com os dados, debates de ferramentas, dúvidas frequentes, playbooks e projetos extraídos do grupo **GERAL** da comunidade **Exército de Bots** (23 a 27 de novembro de 2026).

Site publicado: https://exercitodebots.com/

## Organização das abas

- **Resumo & Dados:** 5 conclusões rápidas da semana, gráficos de volume diário, horários de pico, assuntos mais citados (clicáveis), top contribuidores e distribuição por DDD.
- **Tecnologias:** tabela compacta com veredito em uma linha; clique em qualquer ferramenta para abrir prós, contras e quando usar em um painel lateral.
- **Dúvidas & Guias:** 3 playbooks práticos (Método Maestro, economia de tokens e VPS Oracle grátis) e 14 dúvidas frequentes recolhidas com resumo de uma linha.
- **Ferramentas & Links:** stack compartilhada pelo Gabriel Buzzi Venturi, links citados no grupo e 12 ferramentas open source de segurança.
- **Projetos:** 18 projetos e operações da comunidade, filtráveis por área.

## Chat

O botão **Pergunte ao bot** abre um chat sobre a semana analisada. O Liquid d1.2-ultra identifica o assunto e, quando a pessoa procura uma página, devolve um atalho. Para perguntas sobre o conteúdo, o Claude Haiku 5.5 responde em esforço médio com os dados públicos do portal.

O GitHub Pages serve a interface. O Cloudflare Worker atende `/api/chat`, limita cada IP a 4 perguntas por minuto e 15 por hora entre todas as regiões do Cloudflare e lê a chave pelo secret `OPENROUTER_API_KEY`. A chave dedicada tem um limite diário de US$ 1 na OpenRouter. O navegador guarda até três trocas de mensagens em memória para dar contexto à pergunta seguinte.

Para publicar alterações no Worker, use `npx wrangler deploy` dentro de `worker/`. Para instalar ou trocar a chave, use `npx wrangler secret put OPENROUTER_API_KEY` no mesmo diretório. O endereço `/api/health` confirma que o Worker está no ar com o secret configurado.

## Privacidade

Nenhum número de telefone completo, e-mail pessoal ou arquivo bruto de conversa existe neste repositório. Apenas nomes de exibição públicos e códigos DDD agregados aparecem nos dados.

## Rodar localmente

```bash
python3 -m http.server 8080
```
