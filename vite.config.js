import { resolve } from 'node:path';

export default {
  base: process.env.VERCEL ? '/' : '/3d-portfolio/',
  // JSX/TSX de l'univers 3D de l'Orbital Museum (React Three Fiber)
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: 'build',
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        museum: resolve(process.cwd(), 'musee/index.html'),
        orbital: resolve(process.cwd(), 'orbital/index.html'),
        notFound: resolve(process.cwd(), '404.html')
      }
    }
  }
};
import { resolve } from 'node:path';
import { loadEnv } from 'vite';
import { handleVoiceRequest } from './api/voice.js';

/**
 * Vite rewrites `/foo` in `href` and `src` attributes to `{base}foo`, but it
 * does NOT touch `<meta content="...">`. The Open Graph images would therefore
 * 404 on any deployment whose base is not `/` (GitHub Pages serves this site
 * under /3d-portfolio/). This plugin applies the same rewrite to the share
 * image meta tags.
 */
function rewriteMetaAssets(base) {
  return {
    name: 'newera-rewrite-meta-assets',
    transformIndexHtml(html) {
      if (base === '/') return html;
      return html.replace(
        /(<meta\b[^>]*\bcontent=")\/(images\/[^"]+)(")/g,
        (_match, head, path, tail) => `${head}${base}${path}${tail}`,
      );
    },
  };
}

function localVoiceApi(env) {
  const handle = (req, res) => handleVoiceRequest(req, res, { env });
  return {
    name: 'newera-elevenlabs-local-api',
    configureServer(server) {
      server.middlewares.use('/api/voice', handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/voice', handle);
    },
  };
}

export default ({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const base = process.env.VERCEL ? '/' : '/3d-portfolio/';
  return {
    base,
    plugins: [rewriteMetaAssets(base), localVoiceApi(env)],
    build: {
      outDir: 'build',
      rollupOptions: {
        input: {
          main: resolve(process.cwd(), 'index.html'),
          museum: resolve(process.cwd(), 'musee/index.html'),
          collection: resolve(process.cwd(), 'collection/index.html'),
          notFound: resolve(process.cwd(), '404.html')
        },
        output: {
          /* Three.js is shared by the landing page and the gallery, so Rollup
             emits it as a common chunk. Left alone it names that chunk after
             whichever module it hashes first — which was
             `litha-coffee-loader-*.js`, making the build log read as though
             the 6.5 KB Litha package weighed 534 KB. Name the vendor chunk
             explicitly so the output says what it actually contains. */
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
            return undefined;
          }
        }
      }
    }
  };
};
