// Configuração inicial. O painel altera e guarda no banco (tabela kv, chave 'cfg').
const FRAMBOESA = { name: 'Pacote Framboesa', tier: 'Exclusivo', price: 159.9, desc: 'O mais completo: frutas, legumes e pré-prontos em maior quantidade.', items: ['Frutas nobres já picadas, em maior quantidade', 'Pacotes de legumes higienizados e picados', 'Itens pré-prontos para o dia a dia', 'A seleção de maior qualidade da safra', 'Prioridade máxima na rota de entrega'] };
export const BAIRROS = ['Centro', 'Jardim Alvorada', 'Vila Nova', 'Santos Dumont', 'Jardim Primaveril', 'Interlagos', 'Lapa', 'Colinos', 'Jupiá', 'Vila Piloto', 'Jardim das Paineiras', 'Nova Três Lagoas'];
export const TPL = [
  { id: 'boasvindas', nome: 'Boas-vindas', txt: 'Olá, {nome}! Seja muito bem-vindo(a) à Frutalis.\nSua assinatura do {plano} ({frequencia}) está confirmada.\nPrimeira entrega: {data}.\nQualquer dúvida é só chamar aqui.' },
  { id: 'lembrete', nome: 'Lembrete de entrega', txt: 'Oi, {nome}! Passando para lembrar que {data} tem entrega do seu {plano} Frutalis no endereço {endereco}.\nSe precisar pular essa entrega, é só responder esta mensagem.' },
  { id: 'rota', nome: 'Saiu para entrega', txt: '{nome}, seu {plano} acabou de sair para entrega e chega em breve. Bom apetite!' },
  { id: 'entregue', nome: 'Entregue', txt: 'Entregue! {nome}, seu {plano} chegou. Conta pra gente o que achou da seleção desta semana?' },
  { id: 'cobranca', nome: 'Pagamento pendente', txt: 'Olá, {nome}, tudo bem? O pagamento da sua assinatura {plano} ({valor}) ainda está pendente.\nPara não pausar suas entregas, regularize por aqui: {link}' },
  { id: 'pausa', nome: 'Assinatura pausada', txt: 'Oi, {nome}! Sentimos sua falta. Sua assinatura {plano} está pausada.\nQuer voltar a receber? A próxima data disponível é {data}.' },
  { id: 'posteste', nome: 'Depois da caixa de teste', txt: 'Oi, {nome}! O que achou da sua caixa de teste {plano}?\nSe quiser receber sempre, a assinatura sai mais em conta e você escolhe o dia. É só assinar por aqui: https://frutalis.com.br/#planos' }
];
export const DEFAULT_CFG = {
  zap: '6792809542',
  gateway: 'asaas',
  plans: {
        morango: { name: 'Pacote Morango', tier: 'Standard', price: 49.9, desc: 'O essencial da Frutalis para o dia a dia.', items: ['Mix de frutas da estação picadas', 'Porções individuais higienizadas', 'Itens complementares a definir'] },
        pitaya: { name: 'Pacote Pitaya', tier: 'Premium', price: 89.9, desc: 'Seleção premium com frutas nobres e exóticas.', items: ['Frutas nobres e exóticas da estação', 'Porções maiores e embalagem especial', 'Itens premium a definir', 'Prioridade na rota de entrega'] },
    framboesa: { ...FRAMBOESA, items: [...FRAMBOESA.items] }
  },
  freq: { semanal: { label: 'Semanal', perMonth: 4, disc: 10 }, quinzenal: { label: 'Quinzenal', perMonth: 2, disc: 5 }, mensal: { label: 'Mensal', perMonth: 1, disc: 0 } },
  days: [2, 4, 6], lead: 2, bairros: BAIRROS, tpl: TPL,
  // Caixa avulsa (caixa de teste): compra única, sem assinatura. Preço = preço por entrega do pacote + acréscimo (%).
  avulsa: { ativo: true, acrescimo: 0 },
  // Cupons de desconto: { code, tipo: 'pct' | 'valor', valor, aplica: 'primeira' | 'todas', alcance: 'todos' | 'assinatura' | 'avulsa', validade, limite, ativo }
  cupons: []
};
