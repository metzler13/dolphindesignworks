// Cloudflare Worker that runs the site and the EmDash admin.
// The D1 database is created on first deploy; the R2 bucket was created in the dashboard.
import { bindings, defineConfig, exports, triggers } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'dolphindesignworks', // must match the Worker name in the Cloudflare dashboard
    compatibilityDate: '2026-02-24',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/worker.ts',
    // Runs scheduled publishing, backups and maintenance every minute.
    triggers: [triggers.scheduled({ schedule: '* * * * *' })],
    env: {
      DB: bindings.d1({ name: 'dolphindesignworks' }),
      MEDIA: bindings.r2({ name: 'dolphindesignworks-media' }),
      EMDASH_ROOMS: bindings.durableObject({ worker: 'dolphindesignworks', exportName: 'EmDashRoom' }),
      IMAGES: bindings.images(),
      // Astro sessions. Pinned to the namespace the first deploy created (dolphindesignworks-session),
      // because KV namespaces are matched by ID, not name, and a second create would fail.
      SESSION: bindings.kv({ id: '3731376447d945deba31421541fc5f42' }),
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: 'sqlite' }),
    },
    observability: { enabled: true },
  },
});
