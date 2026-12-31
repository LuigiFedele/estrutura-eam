# Estrutura EAM

**Acesse: [estrutura-eam.luigiffedele.workers.dev](https://estrutura-eam.luigiffedele.workers.dev/)**

Cadastro rápido da estrutura de uma planta industrial, direto do celular ou do tablet. A pessoa
monta a hierarquia de **sistemas, posições e ativos** em campo e baixa um CSV padronizado para
o Import Utility do HxGN EAM.

Desenvolvido por **Luigi Fedele** · [luigiffedele02@gmail.com](mailto:luigiffedele02@gmail.com)

![Criação de itens, edição do nome, geração do CSV e a árvore no tablet](docs/telas.jpg)

## Por que existe

Cadastrar uma planta no EAM exige repetir pai, tipo, criticidade e numeração em centenas ou
milhares de linhas. Aqui só se digita a descrição: o resto sai da posição do item na estrutura e
dos valores padrão do projeto. Os dados que pedem mais análise, como classe e categoria, são
preenchidos depois, no próprio EAM.

## O que faz

- **Criação em sequência:** a barra fica sempre embaixo e o teclado não fecha entre um item e outro.
- **Navegação por toque:** tocar entra no item; segurar edita o nome na própria barra.
- **Edição da estrutura:** duplica ou move um item com tudo que está abaixo dele, remove e
  desfaz os últimos 100 passos.
- **Busca e árvore completa:** ao lado da lista no tablet e na lupa no celular.
- **Conferência antes do CSV:** aponta descrição vazia, hierarquia inválida e itens sem
  criticidade, e leva direto ao que precisa ser corrigido.
- **CSV pronto para baixar ou compartilhar**, em dois formatos.
- **Funciona sem internet** e pode ser instalado na tela inicial.
- **Sem conta e sem servidor:** os dados ficam só no aparelho.

## Como usar

1. Toque no nome do projeto, no topo, para dar um nome e informar a criticidade padrão.
2. Escolha o tipo na barra de baixo, digite a descrição e dê Enter. Repita para os próximos.
3. Toque em um item para entrar nele e criar o que fica abaixo. O voltar do aparelho volta.
4. Para corrigir um nome, segure o item, edite e dê Enter.
5. Em **⋮** ficam **Duplicar**, **Mover**, **Remover**, o tipo e a criticidade do item.
6. Toque em **CSV**, confira as pendências e baixe o arquivo.

Para instalar, use **Instalar app** ou **Adicionar à tela inicial** no Chrome do Android, ou
**Compartilhar → Adicionar à Tela de Início** no Safari do iPhone.

## Onde os dados ficam

O projeto é salvo sozinho no `localStorage` do navegador e não é enviado a nenhum servidor.
Limpar os dados do site apaga o projeto, e o Safari pode apagá-lo após dias sem uso se o app não
estiver na tela inicial. Use **Menu → Salvar arquivo** (`.eam.json`) para backup ou para
continuar em outro aparelho.

## CSV

O formato é escolhido na tela do CSV (`src/export/buildCsv.ts`):

| Formato               | Arquivos                      | Colunas |
| --------------------- | ----------------------------- | ------- |
| **Lista única**       | 1                             | 6       |
| **Separado por tipo** | Sistemas, Posições e Ativos   | 14      |

Exemplo da lista única:

```csv
Parent ID,Parent category,ID,Description,Category,Criticidade
,,1,Sistema de captação,S,A3
,,2,Sistema de recalque,S,A3
2,S,3,Bomba principal - B01,P,A3
3,P,4,Motor elétrico 50 cv,A,A3
```

No formato separado, organização, data de início e departamento são informados uma vez no
projeto; status e estado saem sempre `I` e `GOOD`. O separador (vírgula ou ponto e vírgula) e a
marca UTF-8 para o Excel ficam em **Opções do arquivo**.

> **Atenção:** nenhum dos dois formatos foi testado no Import Utility ainda. Comece com 2 ou 3
> itens em um ambiente de teste.

### IDs

Os IDs são provisórios: 1, 2, 3… (`src/domain/ids.ts`). Cada item já aponta para o ID do pai, e
os do topo saem com o pai em branco. A pessoa troca pelos números definitivos na planilha.

Sistemas, posições e ativos dividem a mesma sequência: primeiro todos os irmãos; depois, tudo
que está abaixo do primeiro, do segundo e assim por diante. O pai sempre vem antes dos filhos.

Quem já saiu em um CSV mantém o número nos próximos e os itens novos continuam a sequência, para
o mesmo ajuste valer de novo. Em **Projeto** dá para numerar de novo a partir do 1.

### Regras da hierarquia

| Tipo        | Pode ficar abaixo de      |
| ----------- | ------------------------- |
| **Sistema** | Sistema ou Ativo          |
| **Posição** | Sistema ou Posição        |
| **Ativo**   | Sistema, Posição ou Ativo |

Todos podem ficar no topo. As regras estão em `ALLOWED_PARENTS`, em `src/domain/equipment.ts`. A
descrição é obrigatória e, acima de 80 caracteres, gera um aviso.

## Desenvolvimento

Feito com React, TypeScript, Vite, Zustand (estado) e Zod (validação dos arquivos). Precisa do
Node.js 22.12 ou mais novo.

```bash
npm install
npm run dev
```

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | servidor de desenvolvimento                  |
| `npm run build` | verifica os tipos e gera o site em `dist/`   |
| `npm test`      | testes do domínio, da exportação e do estado |
| `npm run lint`  | ESLint                                       |

Para abrir uma versão local no celular, pela mesma rede Wi-Fi, use `npm run build` e depois
`npx vite preview --host`, e acesse o endereço *Network* que aparecer. Instalar, usar sem
internet e compartilhar arquivos só funcionam em https.

### Organização do código

```
src/
  domain/      tipos, árvore, numeração e validação (funções puras)
  export/      colunas e geração dos CSVs (funções puras)
  storage/     localStorage, arquivo de projeto e downloads
  store/       estado do app e desfazer/refazer
  components/  interface em React
```

Para salvar na nuvem no futuro, o ponto de troca é `src/storage/autosave.ts`.

### Publicação

O site é estático e fica na Cloudflare (Workers), com a configuração no `wrangler.jsonc` e os
cabeçalhos em `public/_headers`. Com o repositório conectado, cada push na `main` atualiza o site.

| Campo na Cloudflare | Valor                 |
| ------------------- | --------------------- |
| Nome do projeto     | `estrutura-eam`       |
| Build command       | `npm run build`       |
| Deploy command      | `npx wrangler deploy` |

## Autor

Desenvolvido por **Luigi Fedele**. Dúvidas e sugestões:
[luigiffedele02@gmail.com](mailto:luigiffedele02@gmail.com).
