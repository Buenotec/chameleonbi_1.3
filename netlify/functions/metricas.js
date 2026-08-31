function generateMetrics(projectId) {
  // Gera dados simulados realistas para gráficos
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul'];
  const baseValue = Math.floor(Math.random() * 5000) + 1000;
  
  const lineData = months.map((m, i) => ({
    name: m,
    acessos: Math.floor(baseValue * (1 + (i * 0.1)) + (Math.random() * 500)),
    interacoes: Math.floor((baseValue / 2) * (1 + (i * 0.05)) + (Math.random() * 200))
  }));

  const pieData = [
    { name: 'Desktop', value: Math.floor(Math.random() * 60) + 40 },
    { name: 'Mobile', value: Math.floor(Math.random() * 40) + 10 },
    { name: 'Tablet', value: Math.floor(Math.random() * 10) + 1 }
  ];

  return {
    projectId,
    kpis: {
      totalAcessos: lineData.reduce((acc, curr) => acc + curr.acessos, 0),
      crescimento: "+12.5%",
      tempoMedio: "4m 20s"
    },
    lineData,
    pieData
  };
}

export const handler = async (event, context) => {
  const pathParts = event.path.split('/');
  // Expected path: /.netlify/functions/metricas/p1 or /api/metricas/p1
  const projectId = pathParts[pathParts.length - 1] || 'p1';

  return {
    statusCode: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(generateMetrics(projectId))
  };
};
