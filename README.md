# Estrutura EAM

App web para montar a hierarquia de **sistemas, posições e ativos** e gerar o CSV para o
Import Utility do HxGN EAM. Feito para celular e tablet, roda só no navegador (sem servidor
nem conta), pode ser instalado na tela inicial e funciona sem internet.

## Rodando

```bash
npm install
npm run dev
```

Para abrir no celular ou tablet pela mesma rede Wi-Fi, use `npm run build` e depois
`npx vite preview --host`, e acesse o endereço *Network* que aparecer. Instalar, usar sem internet e compartilhar arquivos só
funcionam com o site publicado em https.

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | servidor de desenvolvimento                  |
| `npm run build` | verifica os tipos e gera o site em `dist/`   |
| `npm test`      | testes do domínio, da exportação e do estado |
| `npm run lint`  | ESLint                                       |

## Publicação

O site é estático e o `netlify.toml` já traz a configuração do Netlify: `npm run build`, pasta
`dist`. Com o repositório conectado, cada push na branch publicada atualiza o site.

## Como usar

- **Criar:** escolha o tipo na barra de baixo, digite a descrição e dê Enter.
- **Entrar:** toque no item para ver e criar o que fica abaixo dele. O voltar do aparelho volta.
- **Renomear:** segure o item até o nome dele aparecer na barra de baixo, edite e dê Enter.
- **⋮** abre os outros campos e as ações **Duplicar** (leva tudo que está abaixo), **Mover** (navegue até o destino e confirme) e **Remover**.
- **Projeto:** toque no nome do projeto para dar o nome e informar a criticidade padrão.

## Onde os dados ficam

O projeto é salvo sozinho no `localStorage` do navegador. Limpar os dados do site apaga o
projeto, e o Safari pode apagá-lo após dias sem uso se o app não estiver na tela inicial. Use
**Salvar arquivo** (`.eam.json`) para backup ou para levar a outro aparelho.

## CSV

Há dois formatos, escolhidos na tela do CSV (`src/export/buildCsv.ts`):

- **Lista única:** 6 colunas (`Parent ID`, `Parent category`, `ID`, `Description`, `Category`,
  `Criticidade`).
- **Separado por tipo:** um arquivo para Sistemas, outro para Posições e outro para Ativos, com
  14 colunas. Organização, data e departamento são informados uma vez no projeto; status e
  estado saem sempre `I` e `GOOD`.

O app é só para o cadastro rápido da planta: classe, categoria e os demais dados são
preenchidos direto no EAM, por isso não saem no CSV.

Nenhum dos dois foi testado no Import Utility ainda.

### IDs

Os IDs do CSV são provisórios: 1, 2, 3… (`src/domain/ids.ts`). Cada item já aponta para o ID do
pai, e os da raiz saem com o pai em branco. A pessoa troca pelos números definitivos na planilha.

Sistemas, posições e ativos dividem a mesma sequência, na ordem usada no EAM: primeiro todos os
irmãos; depois, tudo que está abaixo do primeiro, do segundo e assim por diante.

Quem já saiu em um CSV mantém o número nos próximos e os itens novos continuam a sequência, para
o mesmo ajuste valer de novo. Em **Projeto** dá para numerar de novo a partir do 1.

## Regras

- Sistema fica abaixo de Sistema ou Ativo; Posição, de Sistema ou Posição; Ativo, de qualquer
  tipo. Todos podem ficar na raiz. (`ALLOWED_PARENTS` em `src/domain/equipment.ts`)
- A descrição é obrigatória e, acima de 80 caracteres, gera um aviso.
- No CSV, o pai sempre recebe o ID antes dos filhos.

## Organização do código

```
src/
  domain/      tipos, árvore, numeração e validação (funções puras)
  export/      colunas e geração dos CSVs (funções puras)
  storage/     localStorage, arquivo de projeto e downloads
  store/       estado do app e desfazer/refazer
  components/  interface em React
```

Para salvar na nuvem no futuro, o ponto de troca é `src/storage/autosave.ts`.
