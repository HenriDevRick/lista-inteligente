Minha Compra 🛒 — Versão 8.0 Pro

Este é um aplicativo de lista de compras inteligente desenvolvido com React Native e Expo. Ele foi projetado para facilitar o controle de gastos mensais e de feira, oferecendo ferramentas de comparação de preços e persistência de dados local.

🚀 Funcionalidades
Gestão Dual de Listas: Alternância rápida entre lista Mensal (com categorias) e lista de Feira.

Cálculo em Tempo Real: Subtotais por item e total geral da lista atualizados instantaneamente.

Busca Inteligente: Filtro de pesquisa para localizar itens rapidamente em listas extensas.

Histórico e Comparação: Visualização de variação percentual de preços em relação ao mês anterior (indicadores ↑ e ↓).

Persistência de Dados: Utiliza AsyncStorage para manter os itens salvos mesmo após fechar o app.

Relatórios: Função de exportação de dados em formato CSV para compartilhamento via WhatsApp, E-mail ou salvar em planilhas.

Categorização Customizada: Organização de itens por Alimentos, Higiene, Limpeza e Outros.

🛠️ Tecnologias Utilizadas
React Native / Expo: Framework principal.

Hooks: useState, useMemo, useCallback, useEffect.

Performance: Uso de memo nos componentes de itens e SectionList para renderização eficiente de grandes listas.

Ícones: @expo/vector-icons (Ionicons).

Storage: @react-native-async-storage/async-storage.

📂 Estrutura do Código
O código está organizado de forma modular dentro do arquivo principal:

Configurações e Constantes: Definição de chaves de storage e dados iniciais (Seed Data).

Componente ShoppingItem: Componente otimizado (memoizado) para renderizar cada item da lista.

Lógica de Estado: Gerenciamento de listas, filtros de busca e cálculos matemáticos.

Efeitos (useEffect): Ciclo de vida para carregamento inicial e salvamento automático.

Estilização: Objeto StyleSheet com design moderno, seguindo a paleta Light Blue/Dark Gray.

📖 Como usar
Adicionar Itens: Digite o nome do produto no campo superior e clique no botão +. No modo Mensal, selecione a categoria antes de adicionar.

Marcar como Comprado: Toque no checkbox à esquerda do item.

Atualizar Preços: Insira o valor unitário e a quantidade; o sistema calculará o subtotal automaticamente.

Fechar o Mês: Nas configurações, use o "Fechar Mês Atual" para resetar os checks e salvar os preços atuais como base histórica para o próximo mês.

Exportar: Clique no ícone de compartilhamento no topo para gerar o relatório CSV.

Desenvolvido por Henrique
Estudante de Análise e Desenvolvimento de Sistemas