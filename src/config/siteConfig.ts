export const QILO_SITE_CONFIG = {
  domain: 'qilopos.web.id',
  webUrl: import.meta.env.VITE_WEB_URL || 'https://qilopos.web.id',
  backofficeUrl: import.meta.env.VITE_BACKOFFICE_URL || 'https://qilopos.web.id',
} as const;
