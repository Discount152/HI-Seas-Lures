export type Env = {
  DATABASE_URL: string;
  AUTH_SECRET?: string;
  CORS_ORIGINS?: string;
  ALLOW_ADD_OUT_OF_STOCK?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  LOW_STOCK_ALERT_EMAIL?: string;
  RESEND_API_KEY?: string;
  LOW_STOCK_FROM_EMAIL?: string;
  CRON_SECRET?: string;
  R2_BUCKET?: R2Bucket;
  PUBLIC_API_URL?: string;
};
