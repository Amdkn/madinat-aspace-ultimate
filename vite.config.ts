import { defineConfig, type Plugin } from 'vite';
import { AgentOfficeMirror } from './src/server/agentOfficeMirror';

// Cubefarm sends no CORS headers, so the game reaches it through this same-origin relay (ADR-008):
// /cubefarm/ws (websocket) and /cubefarm/api/* (commands). Target: CUBEFARM_URL, default a local demo office.
const cubefarm = {
  '/cubefarm': {
    target: process.env.CUBEFARM_URL ?? 'http://127.0.0.1:4471',
    changeOrigin: true,
    ws: true,
    rewrite: (p: string) => p.replace(/^\/cubefarm/, ''),
  },
};

// Agent Office (ADR-009): one signed-in, read-only mirror inside this server; the browser polls its snapshot.
// Off unless AGENT_OFFICE_PASSWORD is set; AGENT_OFFICE_URL defaults to a local office on 4600.
function agentOffice(): Plugin {
  let mirror: AgentOfficeMirror | null = null;
  const handler = (_req: unknown, res: { setHeader(k: string, v: string): void; statusCode: number; end(b: string): void }) => {
    const password = process.env.AGENT_OFFICE_PASSWORD;
    res.setHeader('content-type', 'application/json');
    if (!password) {
      res.statusCode = 503;
      res.end(JSON.stringify({ live: false, error: 'AGENT_OFFICE_PASSWORD absent : relais Agent Office désactivé' }));
      return;
    }
    mirror ??= new AgentOfficeMirror(process.env.AGENT_OFFICE_URL ?? 'http://127.0.0.1:4600', password, (m) => console.log(m)).start();
    res.end(JSON.stringify(mirror.snapshot()));
  };
  return {
    name: 'madinat-agent-office',
    configureServer: (server) => void server.middlewares.use('/agentoffice/snapshot', handler as never),
    configurePreviewServer: (server) => void server.middlewares.use('/agentoffice/snapshot', handler as never),
  };
}

export default defineConfig({
  plugins: [agentOffice()],
  base: './',
  server: { proxy: cubefarm },
  preview: { proxy: cubefarm },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as never);
