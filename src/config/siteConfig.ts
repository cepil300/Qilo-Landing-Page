export const QILO_SITE_CONFIG = {
  domain: 'qilopos.web.id',
  webUrl: import.meta.env.VITE_WEB_URL || 'https://qilopos.web.id',
  backofficeUrl: import.meta.env.VITE_BACKOFFICE_URL || 'https://qilopos.web.id',
  dashboardUrl: import.meta.env.VITE_DASHBOARD_URL || 'https://dashboard.qilopos.web.id/',
  supportEmail: 'support@qilopos.web.id',
  downloadApkUrl: 'https://github.com/cepil300/Qilo-POS-Kasir/releases/latest/download/QiloPOS.apk',
} as const;
