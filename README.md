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

- **Criar:** escolha o tipo na barra de baixo, digite a descrição e dê Enter. O código segue a
  sequência que você vem usando (`POS-01` → `POS-02`) e pode ser alterado.
- **Entrar:** toque no item para ver e criar o que fica abaixo dele. O voltar do aparelho volta.
- **⋮** abre os outros campos e as ações **Duplicar** (leva tudo que está abaixo, com códigos
  novos), **Mover** (navegue até o destino e confirme) e **Remover**.
- **Valores padrão:** toque no nome do projeto para preencher organização, departamento etc.
  uma vez só.

## Onde os dados ficam

O projeto é salvo sozinho no `localStorage` do navegador. Limpar os dados do site apaga o
projeto, e o Safari pode apagá-lo após dias sem uso se o app não estiver na tela inicial. Use
**Salvar arquivo** (`.eam.json`) para backup ou para levar a outro aparelho.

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
  domain/      tipos, árvore, códigos e validação (funções puras)
  export/      CSV, layout e geração dos arquivos (funções puras)
  storage/     localStorage, arquivo de projeto e downloads
  store/       estado do app e desfazer/refazer
  components/  interface em React
```

Para salvar na nuvem no futuro, o ponto de troca é `src/storage/autosave.ts`.
