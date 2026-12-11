import 'dotenv/config';

const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: num(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
  mongoDbName: process.env.MONGODB_DB || 'gitrank',
  clerkSecretKey: process.env.CLERK_SECRET_KEY || '',
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || '',
  githubToken: process.env.GITHUB_TOKEN || '',
  githubWebhookSecret: process.env.GITHUB_WEBHOOK_SECRET || '',
  disableJobs: process.env.DISABLE_JOBS === '1',
  scoringOverrides: process.env.SCORING_OVERRIDES || '',
};

env.isProd = env.nodeEnv === 'production';
// Demo auth is only ever allowed outside production and when Clerk is not configured.
env.demoAuth = !env.clerkSecretKey && !env.isProd;

if (env.isProd && !env.clerkSecretKey) {
  throw new Error('CLERK_SECRET_KEY is required in production');
}
