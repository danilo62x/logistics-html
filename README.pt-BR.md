# Logística / HTML

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

App de logística em HTML + Tailwind: site público (rastrear pedido, cotação) e operação com dashboard (entregas, em rota, atrasadas, SLA), pedidos/remessas com timeline de rastreio, rotas com paradas, mapa estilizado ao vivo e motoristas/frota. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Rastreamento com timeline e mapa estilizado
- Pedidos/remessas com filtros e status
- Rotas com paradas e mapa ao vivo
- Dashboard: entregas, em rota, atrasadas, SLA
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Rastrear: Timeline e mapa estilizado
- Pedidos: Remessas e status
- Rotas / Mapa: Paradas e posições ao vivo
- Dashboard: Entregas e SLA

## Stack

- HTML5
- JavaScript
- Tailwind CSS v4
- ApexCharts

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `operador@log.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.
Gera as páginas e assets otimizados em `dist/`. Os arquivos HTML também funcionam servidos direto por qualquer servidor estático.

## Estrutura do projeto

```
15 HTML pages at the root
assets/
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- React 19: https://github.com/danilo62x/logistics-react
- Vue 3: https://github.com/danilo62x/logistics-vue3
- Angular 19: https://github.com/danilo62x/logistics-angular
- Laravel 11: https://github.com/danilo62x/logistics-laravel

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
