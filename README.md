# Econote - Dashboard Financeiro Pessoal

O Econote é um dashboard financeiro pessoal que ajuda você a controlar seus gastos e receitas de forma simples e intuitiva, integrado diretamente com o Google Sheets.

## Funcionalidades Principais

- Visualização de gastos por categoria e período
- Gráficos interativos de pizza e barras
- Filtros por período (7 dias, mês atual, mês anterior, etc.)
- Adição de novos gastos diretamente no sistema
- Histórico completo de transações
- Assistente financeiro inteligente (ChatBot)
- Sincronização em tempo real com Google Sheets

## Tecnologias Utilizadas

- **Frontend**: React, TypeScript, Tailwind CSS
- **Componentes UI**: Shadcn/ui
- **Gráficos**: Recharts
- **Backend**: n8n (automação com Google Sheets)
- **AI**: Google Gemini para o assistente financeiro
- **Autenticação**: Context API personalizada

## Configuração do Ambiente

### Pré-requisitos

- Node.js (v18+)
- npm ou yarn
- Conta no n8n (para integração com Google Sheets)
- Conta no Google Cloud para acessar a API do Google Sheets

### Instalação

1. Clone o repositório:
   ```bash
   git clone https://github.com/sofiapetersen/eco-note.git
   cd econote
   ```

2. Instale as dependências:
   ```bash
   npm install
   # ou
   yarn install
   ```

3. Substitua com os links dos seus webhooks.

4. Inicie o servidor de desenvolvimento:
   ```bash
   npm start
   # ou
   yarn start
   ```

## Configuração do n8n

O projeto utiliza o n8n para integração com o Google Sheets. O fluxo principal inclui:

1. **Webhooks** para comunicação com o frontend
2. **Google Sheets Nodes** para leitura/escrita de dados
3. **Fluxos condicionais** para validação de dados
4. **AI Agent** para o assistente financeiro