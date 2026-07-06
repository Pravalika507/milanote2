import 'dotenv/config';
import { defineConfig } from '@prisma/config';

export default defineConfig({
  schema: './prisma/schema.prisma',

  // Required for db push / db pull / studio
  datasource: {
    url: process.env.DATABASE_URL,
  },

  // Required for migrate dev / migrate deploy
  migrate: {
    adapter: async (env: Record<string, string | undefined>) => {
      const { PrismaPg } = await import('@prisma/adapter-pg');
      const { Pool } = await import('pg');
      return new PrismaPg(
        new Pool({ connectionString: env['DATABASE_URL'] ?? process.env.DATABASE_URL })
      );
    },
  },
});
