import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { env: { PANEL_DB: 'pglite', PANEL_PG_URL: '', PANEL_PG_SCHEMA: '', PANEL_PG_TLS: '', PANEL_PG_CA: '', NODE_EXTRA_CA_CERTS: '' } } });
