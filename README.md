# Sialdrill — Relatórios Fotográficos de Ramais

Nova interface de conferência fotográfica em React + Vite.

## Executar no VS Code
1. Extraia o ZIP e abra a pasta no VS Code.
2. Instale Node.js (versão 20 ou superior recomendada).
3. No terminal, execute `npm install`.
4. Execute `npm run dev`.
5. Abra o endereço local indicado pelo Vite (normalmente `http://localhost:5173`).

## Principais recursos
- Painel com total de imóveis, fotos, conferidas e pendentes.
- Conferência individual: campos de legenda editáveis acima da fotografia, com visualização ampliada abaixo.
- Edição direta da legenda: endereço, número, rede de gás, distância e lado; alterações atualizam o cadastro e são utilizadas na tabela e no PDF.
- Navegação entre fotografias, indicadores de conferência e revisão em tabela.
- Paridade automática: número par = Par; número ímpar = Ímpar. A classificação pode ser ajustada manualmente.
- Importação de múltiplas fotografias e associação em ordem aos imóveis sem foto; conferir cada associação antes de exportar.
- Relatório PDF com tabela geral e uma fotografia grande por página.
- Mapeamento com PDF próprio e gerenciamento de consórcios.

## Limitação importante
Esta versão, assim como a anterior, ainda mantém os dados e imagens na memória da página. Atualizar ou fechar o navegador pode apagar o trabalho. Para uso compartilhado e seguro na Vercel, o próximo passo é implementar armazenamento persistente e autenticação (por exemplo, Supabase ou outro banco aprovado pela empresa).
