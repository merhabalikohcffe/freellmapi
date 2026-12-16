import { DurableObject } from 'cloudflare:workers';

const PORT = 3001;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const SNAPSHOT_INTERVAL_MS = 5 * 60 * 1000;

/**
 * A single Durable Object owns the FreeLLMAPI instance so all requests reach
 * the same SQLite database. Cloudflare Container disks are ephemeral, so this
 * periodically snapshots the container filesystem and restores the latest
 * snapshot after a stop/restart. This is best-effort recovery, not a substitute
 * for an application-level, transactionally consistent database backup.
 */
export class FreeLLMAPIContainer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.starting = undefined;
  }

  async fetch(request) {
    await this.ensureContainer();
    await this.scheduleSnapshot();

    const target = new URL(request.url);
    target.protocol = 'http:';
    target.host = 'container';
    const forwarded = new Request(target, request);
    forwarded.headers.delete('host');

    return this.ctx.container.getTcpPort(PORT).fetch(forwarded);
  }

  async alarm() {
    const container = this.ctx.container;
    if (container?.running) {
      try {
        const snapshot = await container.snapshotContainer({ name: 'freellmapi-state' });
        await this.ctx.storage.put('containerSnapshot', snapshot);
      } catch (error) {
        // Do not take the dashboard/API offline just because a snapshot failed.
        console.error('[cloudflare] container snapshot failed:', error);
      }
    }
    await this.ctx.storage.setAlarm(Date.now() + SNAPSHOT_INTERVAL_MS);
  }

  async ensureContainer() {
    if (this.starting) return this.starting;

    this.starting = this.startAndWaitForPort();
    try {
      await this.starting;
    } finally {
      this.starting = undefined;
    }
  }

  async startAndWaitForPort() {
    if (!this.env.ENCRYPTION_KEY) {
      throw new Error('Missing ENCRYPTION_KEY Worker secret; add it with wrangler secret put ENCRYPTION_KEY');
    }

    const container = this.ctx.container;
    if (!container.running) {
      const containerSnapshot = await this.ctx.storage.get('containerSnapshot');
      container.start({
        image: container.images.base,
        ...(containerSnapshot ? { containerSnapshot } : {}),
        instance: 'lite',
        enableInternet: true,
        env: {
          ENCRYPTION_KEY: this.env.ENCRYPTION_KEY,
          HOST: '0.0.0.0',
          PORT: String(PORT),
          NODE_ENV: 'production',
          TRUST_PROXY: '1',
        },
      });
    }

    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);
    const port = container.getTcpPort(PORT);
    for (let attempt = 0; attempt < 120; attempt += 1) {
      try {
        const response = await port.fetch('http://container/api/ping', {
          signal: AbortSignal.timeout(1000),
        });
        await response.body?.cancel();
        if (response.ok) return;
      } catch {
        // The app can take time to initialize its database and model catalog.
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new Error('FreeLLMAPI container did not become ready on port 3001');
  }

  async scheduleSnapshot() {
    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + SNAPSHOT_INTERVAL_MS);
    }
  }
}

export default {
  async fetch(request, env) {
    const instance = env.FREELLMAPI.getByName('freellmapi-single-instance');
    return instance.fetch(request);
  },
};
