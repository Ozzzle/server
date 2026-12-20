import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

config({ path: '../.env' });

const { DATABASE_URL, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // 서버(도커)는 DATABASE_URL, 로컬 CLI는 .env 값으로 localhost:5433에 접속
    url:
      DATABASE_URL ??
      `postgresql://${DB_USER}:${encodeURIComponent(DB_PASSWORD ?? '')}@localhost:5433/${DB_NAME}`,
  },
});
