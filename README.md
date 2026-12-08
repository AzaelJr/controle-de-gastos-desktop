# Controle de Gastos — Desktop (Windows)

Versão desktop para Windows do app **Controle de Gastos**, feita em Electron.
Mesmas funções do app original: lançamentos de entradas e saídas, saldo do mês,
gráficos mensais e a regra mensal do Pix para a Luanna Arantes Nilo.

## O que está incluído

- Lançamentos manuais de entrada/saída com descrição, valor em R$, categoria e data
- Editar e excluir lançamentos
- Categorias fixas, nesta ordem: GAMES, Serviços, Hardwares, Montagem de PC,
  Montagem de Watercooler, "Impostos, Pensão e Contribuições"
- Saldo do mês com entradas, saídas e seletor de mês
- Gráficos mensais: pizza por categoria (entradas/saídas) e barras de
  entradas x saídas dos últimos 6 meses
- Regra mensal: Pix para **Luanna Arantes Nilo** em
  "Impostos, Pensão e Contribuições", todo mês no dia 30, valor informado na
  hora do lançamento, com botão **Lançar** (não lança duas vezes no mesmo mês)
- Visual verde com papel quente, valores em R$, marca "AZAEL JR"
- Dados salvos **localmente no computador** (arquivo JSON na pasta de dados do
  usuário do Windows), sem servidor e sem conta

## O que ficou de fora (de propósito)

- **Não há sincronização com os apps de orçamento do Muse.** No app original,
  um orçamento de serviço marcado como pago entrava sozinho aqui. Nesta versão
  desktop os dados são só locais: nada do Muse entra automaticamente, e nada
  daqui volta para o Muse. Os lançamentos precisam ser feitos à mão.

## Como baixar o .exe (sem instalar nada)

1. Abra a aba **Actions** deste repositório no GitHub.
2. Clique na execução mais recente do fluxo **"Build Windows (.exe)"**.
3. No fim da página, em **Artifacts**, baixe
   **Controle-de-Gastos-Windows**.
4. Descompacte o `.zip` e rode o instalador `.exe`.

> O instalador é gerado automaticamente pelo GitHub Actions a cada push na
> branch `main`. O primeiro build pode levar alguns minutos.

## Como rodar no computador (para testar ou desenvolver)

Pré-requisitos: [Node.js 20](https://nodejs.org/) instalado no Windows.

```bash
npm install
npm start
```

Para gerar o instalador localmente no Windows:

```bash
npm run dist
```

O instalador sai na pasta `dist/`.

## Estrutura do projeto

```
main.js                  # processo principal do Electron (janela + dados locais)
preload.js               # ponte segura entre a janela e o processo principal
renderer/
  index.html             # tela do app
  styles.css             # visual verde / papel quente
  renderer.js            # lançamentos, gráficos em canvas e regra da Luanna
.github/workflows/
  build-windows.yml      # gera o .exe no GitHub Actions (Windows)
```

## Privacidade

Os dados ficam só no seu computador. Nada é enviado para nenhum servidor.
