
import { GoogleGenAI, Type } from "@google/genai";
import { Report, ReportType } from '../types';

// Initialize the Gemini API client lazily to prevent crashes if key is missing
let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (!aiInstance) {
    const apiKey = (typeof process !== 'undefined' && (process.env.GEMINI_API_KEY || process.env.API_KEY)) || '';
    if (!apiKey) {
      return null;
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
};

// Cache to prevent duplicate calls and conserve quota
let cachedInsight: { hash: string; data: { suggestions: string[]; costInsight: string }; timestamp: number } | null = null;

const generateLocalSmartInsights = (reports: Report[]): { suggestions: string[]; costInsight: string } => {
  const embeddedCount = reports.filter(r => r.type === ReportType.EMBEDDED).length;
  const publicCount = reports.filter(r => r.type === ReportType.PUBLIC).length;
  const appCount = reports.filter(r => r.type === ReportType.APP).length;
  const highRiskCount = reports.filter(r => r.riskLevel === 'ALTO').length;
  const total = reports.length || 1;

  const suggestions: string[] = [];

  if (embeddedCount > 2) {
    suggestions.push(`Migrar ${Math.min(2, embeddedCount)} relatórios Embedded de baixo risco para modo Público/App para reduzir consumo de capacidade A SKU.`);
  } else {
    suggestions.push("Configurar agendamento de auto-pause para a capacidade Power BI Embedded fora do horário comercial.");
  }

  if (highRiskCount > 0) {
    suggestions.push(`Revisar as permissões de acesso e exigir MFA nos ${highRiskCount} relatório(s) classificados com risco ALTO.`);
  } else {
    suggestions.push("Manter as regras de isolamento de governança e monitoramento de logs de auditoria ativos.");
  }

  if (publicCount > 0) {
    suggestions.push(`Auditar periodicamente os ${publicCount} links públicos para garantir que não exponham dados sensíveis (LGPD).`);
  }

  const estimatedLoad = Math.min(95, Math.max(35, Math.round((embeddedCount * 25) + (appCount * 10))));

  return {
    suggestions,
    costInsight: `Carga estimada em ${estimatedLoad}% da capacidade A1 contratada (${embeddedCount} embedded, ${appCount} apps ativos).`
  };
};

export const getAIOptimizationSuggestions = async (reports: Report[], retries = 1, delay = 1500) => {
  if (!reports || reports.length === 0) {
    return {
      suggestions: [
        "Adicione relatórios ao catálogo para receber recomendações de capacidade.",
        "Monitore o consumo das capacidades de governança no painel administrativo."
      ],
      costInsight: "Sem relatórios suficientes para projetar custos de A SKU."
    };
  }

  // Generate lightweight cache hash
  const currentHash = reports.map(r => `${r.id}-${r.type}-${r.riskLevel}`).join('|');
  const now = Date.now();

  // Return cached result if fresh within 5 minutes
  if (cachedInsight && cachedInsight.hash === currentHash && (now - cachedInsight.timestamp) < 5 * 60 * 1000) {
    return cachedInsight.data;
  }

  try {
    const ai = getAI();
    if (!ai) {
      const localResult = generateLocalSmartInsights(reports);
      cachedInsight = { hash: currentHash, data: localResult, timestamp: now };
      return localResult;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: `Análise do inventário de ${reports.length} relatórios do Power BI para otimização de custo (SKU A do Embedded) e governança de segurança.
      Dados: ${JSON.stringify(reports.map(r => ({ nome: r.name, tipo: r.type, risco: r.riskLevel })))}
      
      Retorne 2 a 3 sugestões curtas, práticas e em português brasileiro, além de um resumo de custo estimado.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            costInsight: { type: Type.STRING }
          },
          required: ["suggestions", "costInsight"]
        }
      }
    });

    const jsonStr = response.text?.trim() || "{}";
    const parsed = JSON.parse(jsonStr);

    if (parsed && Array.isArray(parsed.suggestions) && parsed.costInsight) {
      cachedInsight = { hash: currentHash, data: parsed, timestamp: now };
      return parsed;
    }

    throw new Error("Formato de resposta inesperado");
  } catch (error: any) {
    const isRateLimitOrQuota = 
      error?.message?.includes("429") || 
      error?.status === "RESOURCE_EXHAUSTED" || 
      error?.error?.code === 429 ||
      error?.message?.includes("quota");

    if (isRateLimitOrQuota) {
      console.warn("Gemini Quota/Rate Limit atingido. Utilizando modelo inteligente de otimização local baseado em regras.");
    } else {
      console.warn("Aviso na chamada Gemini AI:", error?.message || error);
    }

    // Return instant smart local insights without breaking the UI
    const localResult = generateLocalSmartInsights(reports);
    cachedInsight = { hash: currentHash, data: localResult, timestamp: now };
    return localResult;
  }
};

