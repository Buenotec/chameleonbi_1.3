
export type ViewMode = 'web' | 'mobile';

export enum ReportType {
  EMBEDDED = 'EMBEDDED',
  PUBLIC = 'PUBLIC',
  EXTERNAL = 'EXTERNAL',
  APP = 'APP'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  VIEWER = 'VIEWER',
  EDITOR = 'EDITOR'
}

export interface TenantConfig {
  companyName: string;
  subtitle?: string;
  description?: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  faviconUrl: string;
  adminPassword?: string;
  defaultAnimation?: 'neural' | 'telemetry' | 'matrix' | 'fleet';
  lastSyncedAt?: string;
  customDefaultUrls?: { name: string; url: string }[];
}

export interface Report {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  type: ReportType | string;
  workspaceId?: string;
  reportId?: string;
  datasetId?: string;
  publicUrl?: string;
  category: string;
  thumbnailUrl: string;
  videoUrl?: string;
  isFavorite: boolean;
  isUnderDevelopment?: boolean;
  isTesting?: boolean;
  tags: string[];
  riskLevel: 'BAIXO' | 'MÉDIO' | 'ALTO';
  accessCount?: number;
  updatedAt?: number;
  paginas?: any[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string;
  avatarUrl: string;
}

export interface CapacityStatus {
  isActive: boolean;
  sku: string;
  memoryUsage: number;
  cpuUsage: number;
  estimatedCost: number;
}

export interface Notification {
  id: string | number;
  title: string;
  desc: string;
  icon: any;
  color: string;
  time: string;
}

export interface SlideItem {
  id: string;
  projectId: string;
  projectName: string;
  titulo: string;
  paginaNome: string;
  pageName?: string;
  url: string;
  tipo: 'BI' | 'App' | string;
  status: 'ativo' | 'manutencao' | 'inativo' | string;
  enabled: boolean;
  renderMode: 'snapshot' | 'live' | 'hybrid';
  snapshotImage?: string;
  duration: number; // in seconds
  descricao?: string;
  kpis?: { label: string; value: string; change?: string }[];
}

export interface RoletaConfig {
  autoStart: boolean;
  globalDuration: number;
  transitionEffect: 'slide' | 'fade' | 'zoom' | 'flip';
  preferredMode: 'snapshot' | 'live' | 'hybrid';
  showFooterBanner: boolean;
  slides: SlideItem[];
}

