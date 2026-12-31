# Estrutura EAM

App web para montar a hierarquia de **sistemas, posições e ativos** e gerar o CSV para o
Import Utility do HxGN EAM. Roda só no navegador: não há servidor nem conta.

## Rodando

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

## Onde os dados ficam

O projeto é salvo sozinho no `localStorage` do navegador. Limpar os dados do site apaga o
projeto: use **Salvar arquivo** (`.eam.json`) para backup ou para levar a outro computador.

## Layout do CSV

As colunas do Import Utility dependem da tela e da configuração de cada EAM, por isso o app
usa o modelo gerado pelo próprio EAM:

1. No EAM, abra a tela do equipamento, clique com o botão direito e escolha
   *Create Import Utility Template*.
2. Salve o arquivo como CSV.
3. No app, abra **Layout do CSV**, carregue o modelo e confira o preenchimento de cada coluna.

As linhas de cabeçalho saem iguais às do modelo. Sem modelo, o app usa um layout provisório
que **não** foi validado no EAM.

## Regras

- Sistema fica abaixo de Sistema; Posição, de Sistema ou Posição; Ativo, de qualquer tipo.
  Todos podem ficar na raiz. (`ALLOWED_PARENTS` em `src/domain/equipment.ts`)
- O código é exportado em maiúsculas e não pode se repetir na mesma organização.
- Código e descrição são obrigatórios. No CSV, o pai sempre vem antes dos filhos.

## Organização do código

```
src/
  domain/      tipos, árvore e validação (funções puras)
  export/      CSV, layout e geração dos arquivos (funções puras)
  storage/     localStorage, arquivo de projeto e downloads
  store/       estado do app e desfazer/refazer
  components/  interface em React
```

Para salvar na nuvem no futuro, o ponto de troca é `src/storage/autosave.ts`.
