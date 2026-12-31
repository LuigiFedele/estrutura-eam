# Estrutura EAM

App web para montar a hierarquia de **sistemas, posições e ativos** e gerar o CSV para o
Import Utility do HxGN EAM. Feito para celular e tablet, roda só no navegador (sem servidor
nem conta), pode ser instalado na tela inicial e funciona sem internet.

## Rodando

```bash
npm install
npm run dev
```

Para abrir no celular ou tablet pela mesma rede Wi-Fi, use `npm run dev -- --host` e acesse o
endereço *Network* que aparecer. Instalar, usar sem internet e compartilhar arquivos só
funcionam com o site publicado em https.

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | servidor de desenvolvimento                  |
| `npm run build` | verifica os tipos e gera o site em `dist/`   |
| `npm test`      | testes do domínio, da exportação e do estado |
| `npm run lint`  | ESLint                                       |

## Como usar

- **Criar:** escolha o tipo na barra de baixo, digite a descrição e dê Enter.
- **Entrar:** toque no item para ver e criar o que fica abaixo dele. O voltar do aparelho volta.
- **⋮** abre os outros campos e as ações **Duplicar** (leva tudo que está abaixo), **Mover** (navegue até o destino e confirme) e **Remover**.
- **Categoria:** escolha ao lado do tipo. Ao repetir uma descrição, o app sugere a mesma
  categoria. Uma nova é digitada em **⋮** e passa a aparecer na lista.
- **Projeto:** toque no nome do projeto para informar a criticidade padrão, o primeiro ID e o
  item do EAM que vai receber a estrutura.

## Onde os dados ficam

O projeto é salvo sozinho no `localStorage` do navegador. Limpar os dados do site apaga o
projeto, e o Safari pode apagá-lo após dias sem uso se o app não estiver na tela inicial. Use
**Salvar arquivo** (`.eam.json`) para backup ou para levar a outro aparelho.

## CSV

Há dois formatos, escolhidos na tela do CSV (`src/export/buildCsv.ts`):

- **Lista única:** 8 colunas (`Parent ID`, `Parent category`, `ID`, `Description`, `Category`,
  `Criticidade`, `Classe`, `Categoria`).
- **Separado por tipo:** um arquivo para Sistemas, outro para Posições e outro para Ativos, com
  14 colunas. Organização, data, departamento, status e estado são informados uma vez no projeto.
  Não leva classe nem categoria.

Nenhum dos dois foi testado no Import Utility ainda.

### Numeração

Sistemas, posições e ativos dividem uma sequência só (`src/domain/ids.ts`). Primeiro são
numerados todos os irmãos; depois, tudo que está abaixo do primeiro, do segundo e assim por diante.

O ID é fixado quando o CSV é gerado: nos próximos, os itens antigos mantêm o número e os novos
continuam a sequência. O app não consulta o EAM, então o primeiro ID precisa ser o início de uma
faixa livre, diferente para cada projeto ou aparelho.

## Regras

- Sistema fica abaixo de Sistema ou Ativo; Posição, de Sistema ou Posição; Ativo, de qualquer
  tipo. Todos podem ficar na raiz. (`ALLOWED_PARENTS` em `src/domain/equipment.ts`)
- A descrição é obrigatória e, acima de 80 caracteres, gera um aviso.
- No CSV, o pai sempre recebe o ID antes dos filhos.

## Organização do código

```
src/
  domain/      tipos, árvore, numeração, categorias e validação (funções puras)
  export/      colunas e geração dos CSVs (funções puras)
  storage/     localStorage, arquivo de projeto e downloads
  store/       estado do app e desfazer/refazer
  components/  interface em React
```

Para salvar na nuvem no futuro, o ponto de troca é `src/storage/autosave.ts`.
