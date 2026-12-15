// Cloudflare Worker that runs the site and the EmDash admin.
// The first deploy creates the D1 database and R2 bucket named below; later deploys reuse them.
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
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: 'sqlite' }),
    },
    observability: { enabled: true },
  },
});
