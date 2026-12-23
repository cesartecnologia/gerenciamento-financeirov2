# Gestão Financeira v13.3 • avaliação local

Abra demo/index.html com duplo clique no Chrome. O arquivo funciona offline. A demonstração usa dados fictícios e tenta guardar as alterações no navegador. O armazenamento de arquivos locais depende das permissões do navegador. Se preferir, use o servidor local abaixo. O botão Sair retorna à tela de demonstração. Não use informações reais no teste.

## Rodar o código no Mac

Na pasta extraída, com Node 22.14 ou mais recente, execute no Terminal

```sh
npm ci
npm test
npm run dev
```

Abra http://127.0.0.1:5173. Para encerrar, pressione Control+C. O comando npm run demo gera novamente demo/index.html. O teste usa src/demo.js e dispensa login. O arquivo baixado e o servidor local guardam dados separados.

## Roteiro

1. Anote os saldos no dashboard. Altere o mês nas setas e retorne ao mês atual.
2. Em Investimentos, cadastre um aporte de R$ 100,50 e um resgate de R$ 50. Confira o acréscimo de R$ 50,50 apenas no saldo investido.
3. Em Contas, dê baixa em Energia elétrica. O saldo operacional deve diminuir R$ 329,00. Pendências ficam fora dos saldos.
4. Em Relatórios, filtre, edite e exporte em PDF e Excel. Os valores na planilha são positivos e o tipo indica o sentido da operação.
5. Alterne o tema no menu. Em Configurações, restaure os exemplos.

Entradas e saídas dos cartões são mensais. Os saldos acumulam até o fim do mês selecionado, incluindo registros com data futura dentro do mês. Para valores ainda em aberto, use Contas.

## Integração existente

O comando npm run build gera a pasta dist com a integração real da v12. Abrir essa versão pode gravar dados reais após login. Não use dist para a demonstração. Nada foi publicado.

A configuração em src/firebase.js e os arquivos vercel.json e vite.config.js permanecem iguais aos da v12. O módulo src/live.js preserva a autenticação por e-mail e Google e as coleções users/{uid}/transactions e users/{uid}/categories. Os registros existentes não precisam de migração. A edição atualiza campos individuais. A exclusão pede confirmação.

As contas em aberto usam a nova coleção users/{uid}/bills. A baixa cria um lançamento e remove a pendência em uma transação do Firestore. Não foram alteradas as regras do projeto. Antes da publicação, valide em ambiente de homologação as permissões de leitura e gravação de bills para o titular, o bloqueio entre usuários, o login e os totais com dados representativos. Confira também a versão que está online e faça backup antes da troca. Este pacote parte da v12 fornecida e não inclui cópia do banco.
