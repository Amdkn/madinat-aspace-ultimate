// Server half of the Agent Office adapter (ADR-009). Runs inside the game's Vite dev/preview server only:
// signs in with AGENT_OFFICE_PASSWORD, keeps ONE websocket to AGENT_OFFICE_URL, folds frames with the pure
// mapper, and serves GET /agentoffice/snapshot already in the city's language. Read-only: it sends nothing but
// the sign-in. The password never reaches the browser.

import { applyAoMsg, aoToCity, emptyAoState, type AoMsg } from '../adapters/agentOffice';

export class AgentOfficeMirror {
  state = emptyAoState();
  live = false;
  error: string | null = null;
  private ws: WebSocket | null = null;
  private cookie: string | null = null;
  private stopped = false;

  constructor(
    private baseUrl: string,
    private password: string,
    private log: (m: string) => void = () => {},
  ) {}

  snapshot() {
    return { live: this.live, error: this.error, version: this.state.version, floors: this.state.floors.length, ...aoToCity(this.state) };
  }

  private async login(): Promise<void> {
    const origin = new URL(this.baseUrl).origin;
    const r = await fetch(`${origin}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ password: this.password }) });
    if (!r.ok) throw new Error(`Agent Office a refusé la connexion (${r.status})`);
    this.cookie = (r.headers.get('set-cookie') ?? '').split(';')[0] || null;
  }

  start(): this {
    const open = async () => {
      if (this.stopped) return;
      try {
        if (!this.cookie) await this.login();
      } catch (e) {
        this.error = (e as Error).message;
        setTimeout(open, 5000);
        return;
      }
      const u = new URL(this.baseUrl);
      const wsUrl = `${u.protocol === 'https:' ? 'wss' : 'ws'}://${u.host}/ws`;
      // Node's WebSocket (undici) accepts headers: the session cookie and the office's own origin.
      const ws = new WebSocket(wsUrl, { headers: { cookie: this.cookie ?? '', origin: u.origin } } as unknown as string[]);
      this.ws = ws;
      ws.onmessage = (m) => {
        try {
          const msg = JSON.parse(String(m.data)) as AoMsg;
          if (msg.t === 'welcome') {
            this.live = true;
            this.error = null;
            this.log(`agent-office: live (${String(msg.version)})`);
          }
          applyAoMsg(this.state, msg);
        } catch {
          /* not JSON: ignore */
        }
      };
      ws.onerror = () => {
        this.error = `Impossible de joindre ${wsUrl}`;
      };
      ws.onclose = () => {
        this.live = false;
        this.cookie = null;
        if (!this.stopped) setTimeout(open, 3000);
      };
    };
    void open();
    return this;
  }

  stop(): void {
    this.stopped = true;
    this.ws?.close();
  }
}
