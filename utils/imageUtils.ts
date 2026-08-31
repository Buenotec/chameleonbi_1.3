// Utility for robust image normalization, direct CDN link conversion, and executive SVG cover generation

export const normalizeImageUrl = (url: string): string => {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim();

  // Remove surrounding quotes or backticks if pasted by accident
  clean = clean.replace(/^["'`]|["'`]$/g, '').trim();

  // Convert GitHub blob links to raw.githubusercontent.com
  // Example: https://github.com/Buenotec/Controle-KM---APP/blob/main/Controle_KM.png
  // To: https://raw.githubusercontent.com/Buenotec/Controle-KM---APP/main/Controle_KM.png
  if (clean.includes('github.com') && clean.includes('/blob/')) {
    clean = clean
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('http://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/');
  } else if (clean.includes('github.com') && clean.includes('/raw/')) {
    clean = clean
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('http://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/raw/', '/');
  }

  // Google Drive share link to direct image link
  if (clean.includes('drive.google.com/file/d/')) {
    const match = clean.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      clean = `https://drive.google.com/uc?export=view&id=${match[1]}`;
    }
  }

  // Dropbox link to direct raw link
  if (clean.includes('dropbox.com') && clean.includes('dl=0')) {
    clean = clean.replace('dl=0', 'raw=1');
  }

  return clean;
};

// Generate an ultra-high quality, standalone Executive Vector SVG cover image (100% resilient, no network dependency)
export const generateExecutiveCoverSvg = (title: string, category: string = 'BI & Analytics', accentColor: string = '#0284c7'): string => {
  const safeTitle = (title || 'Painel de Gestão & Indicadores').slice(0, 36).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCat = (category || 'Dashboard Executivo').toUpperCase().replace(/&/g, '&amp;');

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#050814" />
      <stop offset="40%" stop-color="#0b1329" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.8" />
      <stop offset="50%" stop-color="#6366f1" stop-opacity="0.8" />
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.8" />
    </linearGradient>
    <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.02" />
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
    </pattern>
  </defs>

  <!-- Background Base -->
  <rect width="1200" height="675" fill="url(#bgGrad)"/>
  <rect width="1200" height="675" fill="url(#grid)"/>

  <!-- Ambient Light Orbs -->
  <circle cx="200" cy="180" r="280" fill="${accentColor}" opacity="0.18" filter="blur(60px)"/>
  <circle cx="1000" cy="500" r="300" fill="#6366f1" opacity="0.15" filter="blur(80px)"/>

  <!-- Top Accent Bar -->
  <rect x="0" y="0" width="1200" height="6" fill="url(#glowGrad)"/>

  <!-- Glass Card Container -->
  <rect x="80" y="70" width="1040" height="535" rx="28" fill="url(#cardGrad)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>

  <!-- Category Pill Badge -->
  <rect x="130" y="120" width="220" height="38" rx="12" fill="rgba(14,165,233,0.15)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
  <circle cx="152" cy="139" r="5" fill="#38bdf8"/>
  <text x="170" y="144" fill="#38bdf8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="800" letter-spacing="1.5">${safeCat}</text>

  <!-- Main Title -->
  <text x="130" y="225" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="42" font-weight="900" letter-spacing="-0.5">${safeTitle}</text>
  <text x="130" y="275" fill="#94a3b8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="500">Power BI Intelligence &amp; Performance Telemetry Platform</text>

  <!-- Simulated KPI Charts Graphic -->
  <g transform="translate(130, 320)">
    <!-- KPI 1 -->
    <rect x="0" y="0" width="230" height="150" rx="18" fill="rgba(15,23,42,0.6)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <text x="25" y="40" fill="#64748b" font-family="sans-serif" font-size="12" font-weight="700">STATUS OPERACIONAL</text>
    <text x="25" y="85" fill="#10b981" font-family="sans-serif" font-size="32" font-weight="900">100% ONLINE</text>
    <path d="M 25 120 Q 80 95, 130 115 T 205 100" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>

    <!-- KPI 2 -->
    <rect x="255" y="0" width="230" height="150" rx="18" fill="rgba(15,23,42,0.6)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <text x="280" y="40" fill="#64748b" font-family="sans-serif" font-size="12" font-weight="700">TELEMETRIA ATIVA</text>
    <text x="280" y="85" fill="#38bdf8" font-family="sans-serif" font-size="32" font-weight="900">HD LIVE</text>
    <path d="M 280 120 Q 330 100, 390 125 T 460 95" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>

    <!-- KPI 3 Big Graphic -->
    <rect x="510" y="0" width="430" height="150" rx="18" fill="rgba(15,23,42,0.6)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <text x="535" y="40" fill="#64748b" font-family="sans-serif" font-size="12" font-weight="700">FLUXO DE DADOS &amp; INDICADORES EM TEMPO REAL</text>
    
    <!-- Bar charts -->
    <rect x="535" y="70" width="24" height="55" rx="6" fill="#38bdf8" opacity="0.9"/>
    <rect x="570" y="55" width="24" height="70" rx="6" fill="#6366f1" opacity="0.9"/>
    <rect x="605" y="80" width="24" height="45" rx="6" fill="#818cf8" opacity="0.9"/>
    <rect x="640" y="45" width="24" height="80" rx="6" fill="#38bdf8" opacity="0.9"/>
    <rect x="675" y="60" width="24" height="65" rx="6" fill="#10b981" opacity="0.9"/>
    <rect x="710" y="40" width="24" height="85" rx="6" fill="#38bdf8" opacity="0.9"/>
    <rect x="745" y="50" width="24" height="75" rx="6" fill="#6366f1" opacity="0.9"/>
    <rect x="780" y="35" width="24" height="90" rx="6" fill="#38bdf8" opacity="0.9"/>
    <rect x="815" y="65" width="24" height="60" rx="6" fill="#a855f7" opacity="0.9"/>
    <rect x="850" y="40" width="24" height="85" rx="6" fill="#38bdf8" opacity="0.9"/>
    <rect x="885" y="30" width="24" height="95" rx="6" fill="#10b981" opacity="0.9"/>
  </g>

  <!-- Bottom Brand Watermark -->
  <text x="130" y="550" fill="#475569" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="1">CHAMELEON BI • POWERED BY VIAÇÃO UNI</text>
  <text x="960" y="550" fill="#38bdf8" font-family="sans-serif" font-size="13" font-weight="800">SISTEMA OFICIAL</text>
</svg>
`.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

// Returns a guaranteed working fallback cover
export const getFallbackCover = (title?: string, category?: string): string => {
  return generateExecutiveCoverSvg(title || 'Painel de Indicadores', category || 'Dashboard');
};

// Curated presets with prioritized official raw GitHub links and executive SVG covers
export const CURATED_PRESETS_ENHANCED = [
  // 1. Destaques Oficiais do Sistema (GitHub Buenotec - 100% Confiáveis)
  {
    title: 'Controle KM & Motoristas - APP',
    category: 'Frota & Multas',
    url: 'https://raw.githubusercontent.com/Buenotec/Controle-KM---APP/main/Controle_KM.png',
    tags: ['km', 'motoristas', 'frota', 'multas', 'escala', 'aplicativo']
  },
  {
    title: 'Monitoramento GPS & Mapa Holográfico',
    category: 'Frota & Multas',
    url: 'https://raw.githubusercontent.com/Buenotec/Monitoramento-GPS---Painel/main/UNI_01_mapa_holografico.jpg',
    tags: ['gps', 'mapa', 'holograma', 'frota', 'tráfego', 'telemetria']
  },
  {
    title: 'Dashboard de Frota & Telemetria - UNI',
    category: 'Frota & Multas',
    url: 'https://raw.githubusercontent.com/Buenotec/GPS---Geo-Fleet---APP/main/UNI_07_dashboard.jpg',
    tags: ['frota', 'telemetria', 'dashboard', 'uni', 'veículos', 'radar']
  },
  {
    title: 'Documentação & Operações de Tráfego',
    category: 'Operacional & Logística',
    url: 'https://raw.githubusercontent.com/Buenotec/Documenta-o---Painel2/main/uni_operacoes_2_final.jpg',
    tags: ['documentação', 'operações', 'tráfego', 'logística', 'gestão']
  },
  {
    title: 'Portfólio & Central Executiva de BI',
    category: 'Dashboards & BI',
    url: 'https://raw.githubusercontent.com/Buenotec/Portfolio_1/main/Portfolio_2.png',
    tags: ['portfólio', 'executivo', 'bi', 'power bi', 'gestão']
  },

  // 2. Capas Vetoriais Executivas High-Tech (100% Confiáveis, Zero Dependência Externa)
  {
    title: 'Gestão de Multas & Fiscalização de Tráfego',
    category: 'Frota & Multas',
    url: generateExecutiveCoverSvg('Gestão de Multas & Fiscalização', 'Frota & Trânsito', '#0284c7'),
    tags: ['multa', 'fiscalização', 'velocidade', 'radar', 'trânsito']
  },
  {
    title: 'Cockpit Digital & Telemetria em Tempo Real',
    category: 'Frota & Multas',
    url: generateExecutiveCoverSvg('Cockpit Digital de Telemetria', 'Frota & Velocidade', '#38bdf8'),
    tags: ['cockpit', 'telemetria', 'painel', 'velocidade', 'frota']
  },
  {
    title: 'DRE & Análise de Resultados Financeiros',
    category: 'Financeiro & Vendas',
    url: generateExecutiveCoverSvg('DRE & Indicadores Financeiros', 'Financeiro & Vendas', '#10b981'),
    tags: ['dre', 'financeiro', 'vendas', 'receita', 'faturamento']
  },
  {
    title: 'CCO - Centro de Controle Operacional',
    category: 'Operacional & Logística',
    url: generateExecutiveCoverSvg('CCO - Centro de Controle Operacional', 'Operações & Logística', '#6366f1'),
    tags: ['cco', 'controle', 'operações', 'logística', 'ccon']
  },
  {
    title: 'Gestão de Pessoas & Produtividade Corporativa',
    category: 'RH & Governança',
    url: generateExecutiveCoverSvg('Gestão de Pessoas & RH Estratégico', 'RH & Governança', '#8b5cf6'),
    tags: ['rh', 'pessoas', 'equipe', 'treinamento', 'governança']
  },
  {
    title: 'Big Data & Inteligência Artificial 4K',
    category: 'Dashboards & BI',
    url: generateExecutiveCoverSvg('Big Data & Inteligência Analítica', 'Dashboards & BI', '#0ea5e9'),
    tags: ['big data', 'ia', 'inteligência', 'analytics', 'dados']
  }
];
