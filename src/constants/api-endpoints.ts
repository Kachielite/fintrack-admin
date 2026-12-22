export const API_ENDPOINTS = {
  // Auth
  ADMIN_LOGIN: '/admin/auth/login',
  ADMIN_LOGOUT: '/admin/auth/logout',
  ADMIN_ME: '/admin/auth/me',

  // Dashboard
  OVERVIEW: '/admin/overview',
  INGESTION_HEALTH: '/admin/ingestion/health',
  INGESTION_TIMELINE: '/admin/ingestion/timeline',
  TRANSACTION_VOLUME: '/admin/transactions/volume',
  USER_STATS: '/admin/users/stats',
  AI_USAGE: '/admin/ai/usage',
} as const;
