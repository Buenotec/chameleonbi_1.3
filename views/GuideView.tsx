import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  Search, 
  Sparkles, 
  HelpCircle, 
  Layers, 
  CheckCircle2, 
  ArrowRight, 
  LayoutDashboard, 
  PieChart, 
  AppWindow, 
  ShieldCheck, 
  Settings, 
  MonitorPlay, 
  Briefcase, 
  Database, 
  Download, 
  Moon, 
  Sun, 
  Lock, 
  Activity, 
  FileText, 
  Terminal, 
  Share2, 
  Tv, 
  Users, 
  Key, 
  Cpu, 
  Workflow, 
  Lightbulb, 
  Copy, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  ExternalLink,
  Zap,
  Info,
  Sliders,
  Filter,
  RefreshCw,
  Eye,
  Shield,
  Smartphone
} from 'lucide-react';
import { useApp } from '../App';

interface ModuleGuide {
  id: string;
  title: string;
  subtitle: string;
  icon: any;
  color: string;
  badge: string;
  path: string;
  whatIsIt: string;
  whyUseful: string;
  keyFeatures: string[];
  stepByStep: {
    title: string;
    description: string;
  }[];
  technicalTerms: {
    term: string;
    simple: string;
    technical: string;
  }[];
}

interface GlossaryItem {
  term: string;
  category: 'Segurança' | 'Arquitetura' | 'Analytics & BI' | 'Interface' | 'Cloud & Dados';
  simpleExplanation: string;
  technicalExplanation: string;
  whereUsed: string;
}

export const GuideView: React.FC = () => {
  const { config } = useApp();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState<'all' | 'modules' | 'steps' | 'glossary' | 'faq'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>('hub');
  const [expandedFaqId, setExpandedFaqId] = useState<number | null>(0);
  const [copiedTerm, setCopiedTerm] = useState<string | null>(null);
  const [selectedGlossaryCategory, setSelectedGlossaryCategory] = useState<string>('Todos');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTerm(id);
    setTimeout(() => setCopiedTerm(null), 2000);
  };

  // Modules definition with extensive descriptions and step-by-step
  const modules: ModuleGuide[] = [
    {
      id: 'home',
      title: 'Página Inicial & Portal Imersivo',
      subtitle: 'Portal de entrada futurista com navegação quântica',
      icon: Sparkles,
      color: '#38bdf8',
      badge: 'Portal Central',
      path: '/',
      whatIsIt: 'A porta de entrada do ecossistema. Uma interface com efeitos visuais holográficos, física de inclinação 3D nos cards, indicadores em tempo real e atalhos rápidos para todas as áreas analíticas.',
      whyUseful: 'Proporciona uma experiência visual executiva de alto nível, permitindo que gestores, diretores e operadores acessem o módulo desejado em apenas 1 clique sem fricção.',
      keyFeatures: [
        'Cards interativos com física de movimento 3D e rastreamento do cursor',
        'Partículas quânticas flutuantes e mesh gradient dinâmico',
        'Barra de busca global instantânea por relatórios, apps e tags',
        'Atalhos rápidos para instalação PWA, modo TV e troca de temas'
      ],
      stepByStep: [
        {
          title: '1. Acessar o Portal',
          description: 'Ao entrar no sistema, a página inicial apresenta o menu principal e a identidade visual customizada da sua organização.'
        },
        {
          title: '2. Navegar pelos Atalhos 3D',
          description: 'Passe o mouse sobre os cards para interagir com o efeito 3D Tilt e visualizar os tooltips holográficos explicativos.'
        },
        {
          title: '3. Pesquisa Global',
          description: 'Utilize a barra de pesquisa superior para digitar o nome de qualquer indicador ou relatório e ir diretamente a ele.'
        }
      ],
      technicalTerms: [
        {
          term: '3D Tilt Physics (Física de Inclinação)',
          simple: 'Efeito onde o cartão se inclina suavemente acompanhando o movimento do mouse na tela.',
          technical: 'Cálculo vetorial da posição relativa do ponteiro em relação ao container (X/Y) renderizado com CSS 3D Transforms e molas de interpolação Framer Motion.'
        },
        {
          term: 'Holographic Mesh Gradient',
          simple: 'Fundo luminoso com degradês suaves que criam uma estética limpa e moderna.',
          technical: 'Camadas de shaders com opacidades dinâmicas, filtros Gaussian Blur e paleta de cores harmonizada com as variáveis CSS de identidade do Tenant.'
        }
      ]
    },
    {
      id: 'dashboard',
      title: 'Dashboard Analítico Executivo',
      subtitle: 'Telemetria, KPIs agregados e visões estratégicas',
      icon: LayoutDashboard,
      color: '#818cf8',
      badge: 'Visão Estratégica',
      path: '/dashboard',
      whatIsIt: 'Painel que consolida os principais indicadores de desempenho (KPIs), volumetria de dados, gráficos analíticos e telemetria operacional em um único lugar.',
      whyUseful: 'Elimina a necessidade de abrir múltiplos sistemas para checar a saúde do negócio. Reúne métricas operacionais, financeiras e de frota de maneira rápida e visual.',
      keyFeatures: [
        'Cards de métricas em tempo real com variações percentuais comparativas',
        'Gráficos de evolução temporal (Área, Barras, Pizza e Linhas)',
        'Filtros multidimensionais por período, filial, categoria e status',
        'Exportação rápida de dados e integração responsiva'
      ],
      stepByStep: [
        {
          title: '1. Analisar os Indicadores de Topo (KPIs)',
          description: 'Observe os cartões superiores para ver o faturamento, volume atendido, índice de eficiência e metas atingidas.'
        },
        {
          title: '2. Interagir com os Gráficos',
          description: 'Passe o cursor sobre os pontos das curvas ou barras para inspecionar valores exatos e variações em relação ao período anterior.'
        },
        {
          title: '3. Aplicar Filtros Temporais',
          description: 'Selecione o período desejado (Hoje, 7 dias, Mês Atual, Ano) para atualizar instantaneamente todas as métricas simultaneamente.'
        }
      ],
      technicalTerms: [
        {
          term: 'KPI (Key Performance Indicator)',
          simple: 'Indicador-chave de desempenho. É o número mais importante para medir se uma meta está sendo alcançada.',
          technical: 'Métrica quantitativa de alto nível derivada da agregação de registros transacionais via fórmulas analíticas ponderadas.'
        },
        {
          term: 'Telemetria Operacional',
          simple: 'Acompanhamento contínuo e automático do funcionamento e atividades da frota ou do sistema.',
          technical: 'Coleta de fluxos de eventos operacionais distribuídos e consolidação em séries temporais para monitoramento de SLA.'
        }
      ]
    },
    {
      id: 'relatorios',
      title: 'Central de Relatórios Power BI',
      subtitle: 'Catálogo completo de dashboards inteligentes embutidos',
      icon: PieChart,
      color: '#38bdf8',
      badge: 'Power BI Embedded',
      path: '/relatorios',
      whatIsIt: 'Ambiente seguro e otimizado para visualização de relatórios do Microsoft Power BI, organizados por setores (Financeiro, Comercial, Operações, RH, etc.), com suporte a múltiplas abas internas.',
      whyUseful: 'Permite que qualquer colaborador visualize relatórios interativos sem precisar de licença cara instalada na máquina ou logins complexos na web da Microsoft.',
      keyFeatures: [
        'Visualização embedded em alta resolução (Full HD / 4K) com modo Cinema',
        'Navegador de páginas/abas internas do próprio Power BI integrado na barra lateral',
        'Sistema de favoritos rápidos e contagem automática de acessos',
        'Filtros instantâneos por tags, categorias e busca por texto'
      ],
      stepByStep: [
        {
          title: '1. Localizar o Relatório',
          description: 'Acesse a aba "Relatórios" e use as categorias no topo ou o campo de busca para encontrar o dashboard desejado.'
        },
        {
          title: '2. Abrir o Visualizador Otimizado',
          description: 'Clique no card do relatório para abrir o player com carregamento rápido e controle de proporção.'
        },
        {
          title: '3. Trocar de Aba / Página',
          description: 'No menu inferior ou lateral do visualizador, clique nas páginas cadastradas para navegar pelas diferentes seções do Power BI.'
        },
        {
          title: '4. Ativar Modo Tela Cheia',
          description: 'Clique no ícone de expansão para apresentar o relatório em monitores ou reuniões sem as barras do navegador.'
        }
      ],
      technicalTerms: [
        {
          term: 'Power BI Publish to Web / Embedded',
          simple: 'Tecnologia que coloca o relatório da Microsoft dentro do nosso portal com segurança e agilidade.',
          technical: 'Renderização do canvas analítico via Iframe com suporte a tokens de autenticação ou URLs públicas sanitizadas com sandboxing seguro.'
        },
        {
          term: 'Abas / Páginas de Relatório',
          simple: 'Sub-telas dentro de um mesmo arquivo do Power BI contendo análises diferentes.',
          technical: 'Parâmetros de visualização URL (`pageName=ReportSection...`) que alternam a visão ativa no player.'
        }
      ]
    },
    {
      id: 'apps',
      title: 'Aplicativos Web Corporativos',
      subtitle: 'Integração de ferramentas web, formulários e sistemas satélites',
      icon: AppWindow,
      color: '#2dd4bf',
      badge: 'Web Tools',
      path: '/apps',
      whatIsIt: 'Módulo dedicado a rodar sistemas web externos, formulários de apontamento, ferramentas de cálculo e aplicações corporativas diretamente dentro da plataforma.',
      whyUseful: 'Unifica o trabalho diário da equipe em uma única aba do navegador, evitando que o usuário precise memorizar dezenas de links e logins diferentes.',
      keyFeatures: [
        'Execução embutida (Iframe Sandbox) ou abertura externa segura',
        'Controle de permissões para exibição de ferramentas sensíveis',
        'Classificação por departamento e utilidade operacional',
        'Registro de acessos e monitoramento de uso'
      ],
      stepByStep: [
        {
          title: '1. Acessar a Galeria de Apps',
          description: 'Clique em "Apps Web" no menu lateral para visualizar as aplicações homologadas pela sua empresa.'
        },
        {
          title: '2. Executar a Ferramenta',
          description: 'Clique no botão "Abrir App" para carregar a ferramenta na tela ou em uma nova guia rápida.'
        }
      ],
      technicalTerms: [
        {
          term: 'Iframe Sandbox',
          simple: 'Uma janela protegida dentro do site que roda outro aplicativo sem risco de vazamento de senhas.',
          technical: 'Mecanismo de isolamento de contexto do navegador baseado na política de segurança de mesma origem (Same-Origin Policy).'
        }
      ]
    },
    {
      id: 'governanca',
      title: 'Governança, RLS & Auditoria',
      subtitle: 'Segurança cibernética, trilhas de auditoria e conformidade LGPD',
      icon: ShieldCheck,
      color: '#c084fc',
      badge: 'Segurança & RLS',
      path: '/governanca',
      whatIsIt: 'O centro de controle de segurança e compliance do sistema. Monitora cada clique, login, relatório aberto, endereço IP, horário e nível de permissão.',
      whyUseful: 'Garante conformidade com a LGPD (Lei Geral de Proteção de Dados), evita vazamento de relatórios confidenciais e detecta comportamentos anômalos em tempo real.',
      keyFeatures: [
        'Gráficos interativos de tráfego, volume de consultas e acessos por colaborador',
        'Tabela de auditoria em tempo real com exportação para CSV/Excel',
        'Filtro instantâneo ao clicar diretamente nos gráficos analíticos',
        'Gestão de papéis (RBAC): Administrador, Editor, Visualizador e Visitante'
      ],
      stepByStep: [
        {
          title: '1. Acompanhar os Logs em Tempo Real',
          description: 'Acesse "Governança" para ver as últimas ações realizadas por colaboradores e visitantes no sistema.'
        },
        {
          title: '2. Filtrar por Usuário ou Data Clicando no Gráfico',
          description: 'Basta clicar na barra de um colaborador ou em um ponto do gráfico de tráfego para filtrar toda a tabela de auditoria automaticamente.'
        },
        {
          title: '3. Exportar Relatório de Auditoria',
          description: 'Clique em "Exportar CSV" para gerar um arquivo oficial de compliance para envio à diretoria ou auditoria externa.'
        }
      ],
      technicalTerms: [
        {
          term: 'RLS (Row-Level Security)',
          simple: 'Segurança em nível de linha: cada usuário só enxerga os dados da sua própria filial ou departamento.',
          technical: 'Mecanismo de controle de acesso granular que filtra registros na camada de consulta com base no identificador e papel do usuário autenticado.'
        },
        {
          term: 'RBAC (Role-Based Access Control)',
          simple: 'Controle de acesso por função (ex: apenas Administradores podem editar links e cadastrar usuários).',
          technical: 'Modelo de autorização estruturado em perfis de privilégio hierárquicos (ADMIN > EDITOR > VIEWER > GUEST).'
        },
        {
          term: 'Trilha de Auditoria (Audit Log)',
          simple: 'Histórico detalhado e inviolável de tudo o que aconteceu no sistema.',
          technical: 'Registro sequencial imutável de eventos com timestamp ISO, IP de origem, agente do navegador e status de execução.'
        }
      ]
    },
    {
      id: 'administracao',
      title: 'Painel de Administração',
      subtitle: 'Configurações do sistema, gestão de cadastros e personalização',
      icon: Settings,
      color: '#f59e0b',
      badge: 'Gestão Total',
      path: '/administracao',
      whatIsIt: 'Área exclusiva para administradores personalizarem a identidade visual (White-Label), cadastrarem novos relatórios do Power BI, gerenciarem usuários e realizarem backups completos.',
      whyUseful: 'Dá autonomia total à equipe para manter o sistema atualizado sem depender de programadores para alterar links, nomes de relatórios ou logotipos.',
      keyFeatures: [
        'Customização completa de marca (Nome, Subtítulo, Logo, Favicon e Cores Primária/Secundária)',
        'Cadastro e edição ágil de Relatórios com múltiplas páginas e thumbnails',
        'Gestão de Usuários com definição de papéis e troca rápida de perfil',
        'Exportação e Importação de Backup JSON com 1 clique'
      ],
      stepByStep: [
        {
          title: '1. Cadastrar um Novo Relatório',
          description: 'Na aba "Relatórios", clique em "Adicionar Relatório", insira o nome, categoria, URL pública ou embed e adicione as páginas/abas correspondentes.'
        },
        {
          title: '2. Alterar as Cores e o Logo da Empresa',
          description: 'Na aba "Identidade Visual", selecione a nova cor primária e cole a URL da logomarca da sua empresa.'
        },
        {
          title: '3. Fazer Backup dos Dados',
          description: 'Na aba "Segurança & Backups", clique em "Exportar Backup JSON" para baixar uma cópia de segurança completa de tudo que foi configurado.'
        }
      ],
      technicalTerms: [
        {
          term: 'White-Label (Marca Própria)',
          simple: 'Capacidade de trocar o logo, nome e cores para parecer um sistema 100% desenvolvido internamente pela sua empresa.',
          technical: 'Injeção de variáveis de estilização (CSS Custom Properties) no elemento raiz `:root` em tempo de execução.'
        },
        {
          term: 'JSON Backup Snapshot',
          simple: 'Um arquivo de texto leve que contém todos os relatórios, configurações e usuários salvos com segurança.',
          technical: 'Serialização estruturada do estado global da aplicação em schema JSON versão 1.2 para portabilidade e restauração determinística.'
        }
      ]
    },
    {
      id: 'hub',
      title: 'Hub de Projetos, Slides & Modo Roleta (TV)',
      subtitle: 'Apresentações automáticas para telões de salas de controle e reuniões',
      icon: MonitorPlay,
      color: '#6366f1',
      badge: 'War Room & TV',
      path: '/hub',
      whatIsIt: 'Módulo de exibição contínua e rotativa de relatórios. Ideal para TVs de salas de reunião, centros de controle operacional (CCO / NOC) e recepções corporativas.',
      whyUseful: 'Mantém as equipes informadas o tempo todo com números atualizados na parede, sem que ninguém precise ficar clicando para trocar de tela.',
      keyFeatures: [
        'Modo Roleta Automática: alterna entre relatórios selecionados a cada X segundos',
        'Modo TV em tela cheia com barra de progresso luminosa e controles de play/pause',
        'Modo Slides interativo com miniaturas e navegação por teclado (setas)',
        'Configurador visual de relatórios ativos na roleta'
      ],
      stepByStep: [
        {
          title: '1. Acessar o Hub de Projetos',
          description: 'Clique em "Hub de Projetos" no menu lateral.'
        },
        {
          title: '2. Configurar os Relatórios da Roleta',
          description: 'Clique em "Configurar Roleta" e marque quais dashboards devem passar na TV e o tempo de exibição de cada um (ex: 15 segundos).'
        },
        {
          title: '3. Iniciar o Modo TV',
          description: 'Clique em "Iniciar Modo TV" e pressione F11 no teclado do computador conectado ao telão.'
        }
      ],
      technicalTerms: [
        {
          term: 'Modo Roleta / Kiosk Mode',
          simple: 'Sistema que roda sozinho na TV trocando de tela automaticamente sem intervenção humana.',
          technical: 'Ciclo de alternância baseado em temporizadores assíncronos (`setInterval`) com pré-carregamento de frames para transição fluida.'
        },
        {
          term: 'NOC / War Room',
          simple: 'Sala de monitoramento onde ficam os telões com os números da empresa.',
          technical: 'Network Operations Center / Centro de Controle Operacional dedicado ao acompanhamento de métricas críticas em tempo real.'
        }
      ]
    },
    {
      id: 'portfolio',
      title: 'Portfólio de Soluções Executivas',
      subtitle: 'Vitrine de projetos de Business Intelligence e estudos de caso',
      icon: Briefcase,
      color: '#14b8a6',
      badge: 'Showcase',
      path: '/portfolio',
      whatIsIt: 'Galeria visual que exibe todos os projetos desenvolvidos, seus objetivos de negócio, tecnologias aplicadas, métricas de impacto e links diretos para demonstrações ao vivo.',
      whyUseful: 'Excelente para apresentar aos diretores, investidores e clientes o valor gerado pela área de inteligência de dados na organização.',
      keyFeatures: [
        'Cards de projetos com tags de tecnologias (Power BI, Python, SQL, React, etc.)',
        'Indicadores de impacto de negócio (ex: +28% de economia operacional)',
        'Links para visualização imediata do projeto em produção',
        'Filtros por complexidade, tecnologia e setor atendido'
      ],
      stepByStep: [
        {
          title: '1. Explorar o Portfólio',
          description: 'Acesse "Portfólio" no menu lateral para visualizar os cases de sucesso e relatórios em destaque.'
        },
        {
          title: '2. Analisar as Tecnologias e Resultados',
          description: 'Verifique as ferramentas utilizadas e o impacto alcançado por cada projeto.'
        },
        {
          title: '3. Abrir o Projeto ao Vivo',
          description: 'Clique em "Visualizar Projeto" para abrir o dashboard diretamente em ação.'
        }
      ],
      technicalTerms: [
        {
          term: 'Business Intelligence (BI)',
          simple: 'Transformar dados brutos da empresa em relatórios claros que ajudam a tomar decisões inteligentes.',
          technical: 'Conjunto de teorias, metodologias e tecnologias que transformam dados de múltiplas origens em informações estruturadas para suporte à decisão.'
        }
      ]
    }
  ];

  // Technical and Simple Glossary
  const glossary: GlossaryItem[] = [
    {
      term: 'Power BI Embedded',
      category: 'Analytics & BI',
      simpleExplanation: 'Mecanismo que permite colocar os gráficos e relatórios da Microsoft diretamente dentro deste portal sem que você precise abrir o site da Microsoft.',
      technicalExplanation: 'Integração via iframe/SDK REST que carrega os artefatos de visualização do Power BI Service usando URLs sanitizadas ou tokens de acesso Azure Active Directory.',
      whereUsed: 'Na aba Relatórios, no Hub de Projetos e no Modo Roleta/TV.'
    },
    {
      term: 'RLS (Row-Level Security)',
      category: 'Segurança',
      simpleExplanation: 'Segurança em nível de linha: garante que cada pessoa só veja os números que tem autorização para ver (ex: gerente de SP só vê dados de SP).',
      technicalExplanation: 'Filtro dinâmico na camada do modelo de dados baseado no usuário autenticado (USERPRINCIPALNAME / Role), restringindo as linhas retornadas nas consultas DAX/SQL.',
      whereUsed: 'No módulo de Governança e na visualização de relatórios corporativos.'
    },
    {
      term: 'RBAC (Role-Based Access Control)',
      category: 'Segurança',
      simpleExplanation: 'Controle de acesso por papéis: define o que cada perfil pode fazer (Admin pode tudo, Visualizador só pode ver relatórios).',
      technicalExplanation: 'Matriz de permissões estruturada por papéis de usuário (ADMIN, EDITOR, VIEWER, GUEST) validada na interface e nas regras de segurança do banco.',
      whereUsed: 'No Painel de Administração e no controle de menus e botões.'
    },
    {
      term: 'PWA (Progressive Web App)',
      category: 'Interface',
      simpleExplanation: 'Tecnologia que permite instalar este site como se fosse um aplicativo no seu celular (Android/iPhone) ou computador, com ícone próprio e tela cheia.',
      technicalExplanation: 'Aplicação web que utiliza Service Workers, Web App Manifest e cache local para fornecer instalação nativa e recursos de alta performance.',
      whereUsed: 'No botão "Instalar App" no cabeçalho e no menu lateral.'
    },
    {
      term: 'Firebase Firestore NoSQL',
      category: 'Cloud & Dados',
      simpleExplanation: 'Banco de dados na nuvem que salva automaticamente todas as alterações e sincroniza as informações entre os computadores em tempo real.',
      technicalExplanation: 'Banco de dados orientado a documentos NoSQL de escala global do Google Cloud, com listeners em tempo real (`onSnapshot`) e persistência offline.',
      whereUsed: 'Na sincronização de cadastros, logs e configurações da empresa.'
    },
    {
      term: 'Snapshot de Estado',
      category: 'Cloud & Dados',
      simpleExplanation: 'Uma fotografia exata de todas as informações do sistema naquele momento (relatórios, usuários e cores) para que nada seja perdido.',
      technicalExplanation: 'Serialização atômica do estado da aplicação persistida tanto em `localStorage` quanto no arquivo `bi_state_snapshot.json` no workspace.',
      whereUsed: 'No botão de sincronização com ícone de banco de dados e nos backups.'
    },
    {
      term: 'White-Labeling',
      category: 'Interface',
      simpleExplanation: 'Personalizar todo o visual da ferramenta (logotipo, cores, nome) para que ela tenha a cara exata da sua empresa.',
      technicalExplanation: 'Customização dinâmica de tema via CSS Custom Properties no DOM, alterando variáveis de cor primária, secundária e metadados de marca.',
      whereUsed: 'Na aba Administração > Identidade Visual.'
    },
    {
      term: 'Modo Roleta (Kiosk / TV Mode)',
      category: 'Interface',
      simpleExplanation: 'Função que troca automaticamente os relatórios na tela da TV a cada alguns segundos, ideal para telões de monitoramento em salas de reunião.',
      technicalExplanation: 'Loop de renderização assíncrono controlado por temporizador com barra de progresso visual CSS e ciclo determinístico de componentes.',
      whereUsed: 'No Hub de Projetos > Modo Roleta.'
    },
    {
      term: 'Trilha de Auditoria (Audit Trail)',
      category: 'Segurança',
      simpleExplanation: 'Livro de registro digital que anota quem entrou, que horas acessou, qual relatório abriu e de qual computador.',
      technicalExplanation: 'Stream de logs de telemetria contendo identificadores únicos de sessão, IP mascarado, timestamp UTC, ação e status de integridade.',
      whereUsed: 'No módulo de Governança > Auditoria em Tempo Real.'
    },
    {
      term: 'DAX (Data Analysis Expressions)',
      category: 'Analytics & BI',
      simpleExplanation: 'A linguagem de fórmulas usada dentro do Power BI para fazer cálculos rápidos (como somas, médias e comparações de crescimento).',
      technicalExplanation: 'Linguagem funcional de fórmulas do mecanismo tabular da Microsoft para criação de medidas calculadas, colunas e tabelas virtuais.',
      whereUsed: 'Nos cálculos internos dos dashboards do Power BI exibidos no sistema.'
    },
    {
      term: 'Iframe Sandbox',
      category: 'Arquitetura',
      simpleExplanation: 'Uma moldura de proteção que exibe páginas externas na tela sem que elas possam invadir ou roubar dados do restante do sistema.',
      technicalExplanation: 'Elemento HTML `<iframe>` com atributo `sandbox` configurado para isolar a execução de scripts e restringir acesso ao DOM pai.',
      whereUsed: 'Na visualização de Relatórios Power BI e Aplicativos Web.'
    },
    {
      term: 'ETL (Extract, Transform, Load)',
      category: 'Cloud & Dados',
      simpleExplanation: 'O processo de extrair dados de vários sistemas (ex: ERP, planilhas), limpá-los e organizá-los antes de colocar nos gráficos.',
      technicalExplanation: 'Pipeline de engenharia de dados responsável pela extração das fontes de origem, transformação/padronização e carga no data warehouse.',
      whereUsed: 'Nos bastidores da preparação de dados que alimentam os relatórios.'
    }
  ];

  // Frequently Asked Questions
  const faqs = [
    {
      question: 'Como faço para adicionar um novo relatório do Power BI?',
      answer: '1. Acesse o menu lateral e clique em "Administração".\n2. Na aba "Relatórios", clique no botão "+ Novo Relatório".\n3. Preencha o nome do relatório, categoria (ex: Financeiro, Comercial), adicione a URL pública ou embed gerada no Power BI Service e defina as páginas/abas desejadas.\n4. Clique em "Salvar". O relatório aparecerá instantaneamente na Central de Relatórios e no Hub.'
    },
    {
      question: 'Preciso pagar licença do Power BI para cada pessoa que for ver os relatórios?',
      answer: 'Não! Quando os relatórios são publicados com links web ou embedded configurados no portal, os usuários e colaboradores autorizados podem visualizar os dados diretamente pela plataforma de forma rápida e segura.'
    },
    {
      question: 'Como coloco a roleta de relatórios passando em uma TV ou telão?',
      answer: '1. Acesse o "Hub de Projetos" no menu lateral.\n2. Clique em "Configurar Roleta" para selecionar quais relatórios devem rodar e definir o tempo em segundos para cada tela.\n3. Clique em "Iniciar Modo TV" e pressione a tecla F11 no teclado do computador da TV para entrar em tela cheia.'
    },
    {
      question: 'Como funciona a sincronização e backup dos dados?',
      answer: 'O sistema utiliza persistência híbrida em tempo real: todas as alterações são salvas localmente no navegador e sincronizadas com a nuvem (Firebase Firestore). Você também pode clicar no botão com ícone de Banco de Dados no topo da tela para forçar uma sincronização ou ir em Administração > Segurança e baixar um arquivo JSON de backup.'
    },
    {
      question: 'Como mudar o logotipo e as cores da minha empresa?',
      answer: 'Acesse "Administração" > "Identidade Visual". Lá você pode alterar a cor primária, a cor secundária, inserir a URL do seu logo, o ícone do navegador (favicon) e o nome oficial da organização.'
    },
    {
      question: 'Como instalar o aplicativo no celular ou computador?',
      answer: 'Basta clicar no botão "Instalar App" (com ícone de download e badge PWA) localizado no cabeçalho ou no menu lateral. No celular, você também pode tocar em "Compartilhar" > "Adicionar à Tela de Início".'
    }
  ];

  // Filtered modules
  const filteredModules = useMemo(() => {
    if (!searchQuery) return modules;
    const q = searchQuery.toLowerCase();
    return modules.filter(m => 
      m.title.toLowerCase().includes(q) ||
      m.subtitle.toLowerCase().includes(q) ||
      m.whatIsIt.toLowerCase().includes(q) ||
      m.whyUseful.toLowerCase().includes(q) ||
      m.keyFeatures.some(f => f.toLowerCase().includes(q)) ||
      m.technicalTerms.some(t => t.term.toLowerCase().includes(q) || t.simple.toLowerCase().includes(q))
    );
  }, [modules, searchQuery]);

  // Filtered glossary
  const filteredGlossary = useMemo(() => {
    return glossary.filter(item => {
      const matchesCategory = selectedGlossaryCategory === 'Todos' || item.category === selectedGlossaryCategory;
      const matchesSearch = !searchQuery || 
        item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.simpleExplanation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.technicalExplanation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.whereUsed.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [glossary, selectedGlossaryCategory, searchQuery]);

  // Filtered FAQs
  const filteredFaqs = useMemo(() => {
    if (!searchQuery) return faqs;
    const q = searchQuery.toLowerCase();
    return faqs.filter(f => 
      f.question.toLowerCase().includes(q) ||
      f.answer.toLowerCase().includes(q)
    );
  }, [faqs, searchQuery]);

  return (
    <div className="min-h-full pb-20 px-4 sm:px-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      
      {/* Hero Banner with Modern Hologram Accent */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-900 border border-slate-800 dark:border-white/10 p-6 sm:p-10 shadow-2xl backdrop-blur-2xl"
      >
        {/* Glow Shimmer Backgrounds */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#38bdf80a_1px,transparent_1px),linear-gradient(to_bottom,#38bdf80a_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 text-xs font-black tracking-wider uppercase shadow-inner">
              <BookOpen className="w-4 h-4 text-sky-400" />
              <span>Manual & Central de Conhecimento Oficial</span>
            </div>
            
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Guia Completo de <span className="bg-gradient-to-r from-sky-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">Funcionalidades do Sistema</span>
            </h1>
            
            <p className="text-sm sm:text-base text-slate-400 dark:text-slate-300 leading-relaxed">
              Explore o passo a passo detalhado de todas as ferramentas, entenda para que serve cada módulo, como ele auxilia sua empresa no dia a dia e consulte nosso dicionário completo de termos técnicos e simplificados.
            </p>
          </div>

          {/* Quick Metrics Badge */}
          <div className="flex flex-row md:flex-col gap-3 shrink-0 w-full sm:w-auto">
            <div className="flex-1 bg-slate-950/60 border border-white/10 p-3.5 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base font-black text-white">{modules.length} Módulos</div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">100% Documentados</div>
              </div>
            </div>
            
            <div className="flex-1 bg-slate-950/60 border border-white/10 p-3.5 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base font-black text-white">{glossary.length} Termos</div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Glossário Prático</div>
              </div>
            </div>
          </div>
        </div>

        {/* Global Search and Interactive Filter Bar */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full sm:flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 group-focus-within:text-sky-400 transition-colors" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar por funcionalidade, termo técnico, como fazer ou dúvida..."
              className="w-full pl-12 pr-10 py-3.5 bg-slate-950/80 border border-slate-700/80 dark:border-white/10 rounded-2xl text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 shadow-inner transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs bg-slate-800 px-2 py-1 rounded-md"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Quick Category Switcher */}
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 no-scrollbar">
            {[
              { id: 'all', label: 'Tudo' },
              { id: 'modules', label: 'Módulos' },
              { id: 'steps', label: 'Passo a Passo' },
              { id: 'glossary', label: 'Dicionário' },
              { id: 'faq', label: 'FAQ / Dúvidas' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === tab.id
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25 scale-105'
                    : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* SECTION 1: DETAILED MODULES AND FUNCTIONALITIES */}
      {(activeCategory === 'all' || activeCategory === 'modules' || activeCategory === 'steps') && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                <Layers className="w-6 h-6 text-sky-400" />
                Módulos do Sistema & Passo a Passo
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Conheça em detalhes o objetivo de cada tela, como utilizá-la e os termos técnicos associados.
              </p>
            </div>
            <span className="text-xs font-bold text-sky-400 px-3 py-1 bg-sky-500/10 rounded-full border border-sky-500/20">
              {filteredModules.length} encontrados
            </span>
          </div>

          <div className="space-y-4">
            {filteredModules.map((mod, idx) => {
              const isExpanded = expandedModuleId === mod.id;
              const IconComponent = mod.icon;

              return (
                <motion.div
                  key={mod.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`rounded-3xl border transition-all duration-300 overflow-hidden backdrop-blur-xl ${
                    isExpanded 
                      ? 'bg-slate-900/95 dark:bg-slate-900/95 light:bg-white border-sky-500/40 shadow-2xl shadow-sky-500/5 ring-1 ring-sky-500/20' 
                      : 'bg-slate-900/60 dark:bg-slate-900/60 light:bg-white/80 border-slate-800/80 dark:border-white/5 hover:border-slate-700'
                  }`}
                >
                  {/* Module Header Strip */}
                  <div 
                    onClick={() => setExpandedModuleId(isExpanded ? null : mod.id)}
                    className="p-5 sm:p-6 flex items-center justify-between gap-4 cursor-pointer select-none group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div 
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform group-hover:scale-110"
                        style={{ backgroundColor: `${mod.color}20`, color: mod.color, border: `1px solid ${mod.color}40` }}
                      >
                        <IconComponent className="w-6 h-6" />
                      </div>
                      
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white group-hover:text-sky-400 transition-colors">
                            {mod.title}
                          </h3>
                          <span 
                            className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full"
                            style={{ backgroundColor: `${mod.color}25`, color: mod.color }}
                          >
                            {mod.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {mod.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(mod.path);
                        }}
                        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-sky-500 hover:text-white text-slate-300 text-xs font-bold rounded-xl transition-all"
                        title="Ir para este módulo agora"
                      >
                        <span>Acessar Módulo</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="w-8 h-8 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-400 group-hover:text-white transition-colors">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Body Content */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="px-5 pb-6 sm:px-8 sm:pb-8 border-t border-slate-800 dark:border-white/5 space-y-6 pt-5"
                      >
                        {/* Summary Grid: O que é & Em que auxilia */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 dark:border-white/5 space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-black text-sky-400 uppercase tracking-wider">
                              <Info className="w-4 h-4" />
                              O que é este módulo?
                            </div>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                              {mod.whatIsIt}
                            </p>
                          </div>

                          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 dark:border-white/5 space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-black text-emerald-400 uppercase tracking-wider">
                              <Lightbulb className="w-4 h-4" />
                              Em que ele auxilia sua empresa?
                            </div>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                              {mod.whyUseful}
                            </p>
                          </div>
                        </div>

                        {/* Principais Recursos & Diferenciais */}
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Zap className="w-4 h-4 text-amber-400" />
                            Principais Recursos do Módulo
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {mod.keyFeatures.map((feat, fIdx) => (
                              <div 
                                key={fIdx}
                                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 text-xs text-slate-300 font-medium"
                              >
                                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                                <span>{feat}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Passo a Passo de Utilização */}
                        <div className="space-y-3">
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Workflow className="w-4 h-4 text-indigo-400" />
                            Passo a Passo de Como Utilizar
                          </h4>
                          <div className="space-y-2.5">
                            {mod.stepByStep.map((step, sIdx) => (
                              <div 
                                key={sIdx}
                                className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-950 to-slate-900 border border-slate-800 flex items-start gap-3"
                              >
                                <div className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/40 flex items-center justify-center font-mono font-black text-xs shrink-0 mt-0.5">
                                  {sIdx + 1}
                                </div>
                                <div className="space-y-0.5">
                                  <div className="font-bold text-xs sm:text-sm text-slate-200">
                                    {step.title}
                                  </div>
                                  <div className="text-xs text-slate-400 leading-relaxed">
                                    {step.description}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Termos Técnicos do Módulo (Simples x Técnico) */}
                        {mod.technicalTerms && mod.technicalTerms.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                              <Terminal className="w-4 h-4 text-purple-400" />
                              Termos Técnicos & Explicações Simples Deste Módulo
                            </h4>
                            <div className="space-y-3">
                              {mod.technicalTerms.map((term, tIdx) => (
                                <div 
                                  key={tIdx}
                                  className="p-4 rounded-2xl bg-slate-950/80 border border-purple-500/20 space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-extrabold text-sm text-purple-300 flex items-center gap-2">
                                      <span>{term.term}</span>
                                    </span>
                                    <span className="text-[10px] font-mono uppercase bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-md border border-purple-500/20">
                                      Conceito Chave
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                                      <span className="font-bold text-emerald-400 block mb-1">🟢 Em Português Simples:</span>
                                      <p className="text-slate-300 leading-relaxed">{term.simple}</p>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                                      <span className="font-bold text-sky-400 block mb-1">🔵 Termo Técnico & Arquitetura:</span>
                                      <p className="text-slate-400 leading-relaxed font-mono text-[11px]">{term.technical}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Direct Action Link */}
                        <div className="pt-3 flex justify-end">
                          <button
                            onClick={() => navigate(mod.path)}
                            className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-sky-500/20 flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
                          >
                            <span>Ir para {mod.title}</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: GLOSSARY & TECHNICAL DICTIONARY */}
      {(activeCategory === 'all' || activeCategory === 'glossary') && (
        <div className="space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                <Terminal className="w-6 h-6 text-purple-400" />
                Dicionário & Glossário de Termos
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Conceitos técnicos traduzidos em linguagem simples para facilitar a compreensão de todos.
              </p>
            </div>

            {/* Glossary Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 no-scrollbar">
              {['Todos', 'Analytics & BI', 'Segurança', 'Interface', 'Cloud & Dados', 'Arquitetura'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedGlossaryCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedGlossaryCategory === cat
                      ? 'bg-purple-500 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((item, gIdx) => (
              <motion.div
                key={item.term}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: gIdx * 0.03 }}
                className="p-5 rounded-3xl bg-slate-900/80 dark:bg-slate-900/80 light:bg-white border border-slate-800 dark:border-white/10 shadow-lg space-y-3.5 backdrop-blur-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-black text-base text-slate-900 dark:text-white">
                      {item.term}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-400 border border-purple-500/30">
                        {item.category}
                      </span>
                      <button
                        onClick={() => handleCopy(`${item.term}: ${item.simpleExplanation}`, item.term)}
                        className="p-1 text-slate-500 hover:text-slate-300 transition-colors"
                        title="Copiar explicação"
                      >
                        {copiedTerm === item.term ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Simple Explanation */}
                  <div className="p-3 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-slate-300 space-y-1">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-emerald-400" />
                      Significado Simples:
                    </span>
                    <p className="leading-relaxed">{item.simpleExplanation}</p>
                  </div>

                  {/* Technical Explanation */}
                  <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 space-y-1 mt-2 font-mono text-[11.5px]">
                    <span className="font-bold text-sky-400 flex items-center gap-1.5 font-sans">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" />
                      Definição Técnica:
                    </span>
                    <p className="leading-relaxed">{item.technicalExplanation}</p>
                  </div>
                </div>

                {/* Where Used Footer */}
                <div className="pt-2 border-t border-slate-800 dark:border-white/5 text-[11px] text-slate-400 flex items-center justify-between">
                  <span className="font-semibold text-slate-400">Onde é usado:</span>
                  <span className="text-slate-300 font-medium truncate max-w-[200px] text-right">{item.whereUsed}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: FAQ / DÚVIDAS FREQUENTES */}
      {(activeCategory === 'all' || activeCategory === 'faq') && (
        <div className="space-y-6 pt-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
              <HelpCircle className="w-6 h-6 text-amber-400" />
              Perguntas Frequentes & Respostas Práticas (FAQ)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Tire dúvidas comuns sobre o funcionamento, compartilhamento, segurança e operação do sistema.
            </p>
          </div>

          <div className="space-y-3">
            {filteredFaqs.map((faq, fIdx) => {
              const isOpen = expandedFaqId === fIdx;
              return (
                <div
                  key={fIdx}
                  className="rounded-2xl border border-slate-800 dark:border-white/10 bg-slate-900/60 dark:bg-slate-900/60 light:bg-white overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setExpandedFaqId(isOpen ? null : fIdx)}
                    className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-slate-900 dark:text-white hover:text-sky-400 transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center font-black shrink-0">
                        ?
                      </span>
                      {faq.question}
                    </span>
                    <div className="text-slate-400 shrink-0">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-5 pb-5 text-xs sm:text-sm text-slate-300 whitespace-pre-line leading-relaxed border-t border-slate-800/80 pt-3 bg-slate-950/40"
                      >
                        {faq.answer}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Support Prompt */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-sky-900/40 via-indigo-900/30 to-purple-900/40 border border-sky-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h4 className="font-extrabold text-base text-white flex items-center justify-center sm:justify-start gap-2">
            <Sparkles className="w-5 h-5 text-teal-400" />
            Precisa de mais alguma ajuda ou relatório sob medida?
          </h4>
          <p className="text-xs text-slate-300 mt-1">
            Entre em contato com a equipe de BI & Inteligência de Dados para solicitar novos dashboards ou tirar dúvidas técnicas.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate('/portfolio')}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all active:scale-95 cursor-pointer"
          >
            Ver Portfólio
          </button>
          <button
            onClick={() => navigate('/hub')}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-sky-500/25 active:scale-95 transition-all cursor-pointer"
          >
            Acessar Hub de Projetos
          </button>
        </div>
      </div>

    </div>
  );
};
