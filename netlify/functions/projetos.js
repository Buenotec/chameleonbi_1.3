const projetos = [
  {
    id: "p1",
    nome: "Dashboard Financeiro",
    tipo: "BI",
    link: "https://app.powerbi.com/...",
    descricao: "Visão consolidada de receitas e despesas corporativas.",
    status: "ativo",
    ultimaAtualizacao: new Date().toISOString(),
  },
  {
    id: "p2",
    nome: "CRM de Vendas",
    tipo: "App",
    link: "https://meucrm.com",
    descricao: "Gestão do funil de vendas e oportunidades.",
    status: "ativo",
    ultimaAtualizacao: new Date().toISOString(),
  },
  {
    id: "p3",
    nome: "Relatório de RH",
    tipo: "BI",
    link: "https://app.powerbi.com/...",
    descricao: "Análise de turnover, contratações e satisfação.",
    status: "manutencao",
    ultimaAtualizacao: new Date().toISOString(),
  },
  {
    id: "p4",
    nome: "Portal do Cliente",
    tipo: "App",
    link: "https://portal.cliente.com",
    descricao: "Autoatendimento e emissão de segunda via.",
    status: "ativo",
    ultimaAtualizacao: new Date().toISOString(),
  },
  {
    id: "p5",
    nome: "Logística e Frota",
    tipo: "BI",
    link: "https://app.powerbi.com/...",
    descricao: "Monitoramento de rotas e consumo de combustível.",
    status: "inativo",
    ultimaAtualizacao: new Date().toISOString(),
  },
  {
    id: "p6",
    nome: "App de Auditoria",
    tipo: "App",
    link: "https://auditoria.app",
    descricao: "Checklists e vistorias em campo.",
    status: "ativo",
    ultimaAtualizacao: new Date().toISOString(),
  }
];

export const handler = async (event, context) => {
  // Autenticação simples baseada em cabeçalho ou query param
  const apiKey = event.headers['x-api-key'] || event.queryStringParameters?.apiKey;
  const validKey = process.env.HUB_API_KEY || 'demo-key';
  
  if (apiKey !== validKey && process.env.NODE_ENV === 'production') {
    return {
      statusCode: 401,
      body: JSON.stringify({ error: "Unauthorized" })
    };
  }

  return {
    statusCode: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(projetos)
  };
};
