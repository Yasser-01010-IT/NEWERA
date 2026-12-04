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

function legacyThreeImports() {
  return {
    name: 'newera-legacy-three-imports',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source !== 'three' || !importer?.includes('/node_modules/three-legacy/')) return null;
      return this.resolve('three-legacy', importer, { skipSelf: true });
    }
  };
}

export default ({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const base = process.env.VERCEL ? '/' : '/3d-portfolio/';
  return {
    base,
    esbuild: { jsx: 'automatic' },
    plugins: [legacyThreeImports(), rewriteMetaAssets(base), localVoiceApi(env)],
    /* En dev, Vite pré-bundle les dépendances avec esbuild, qui n'utilise pas les
       plugins Vite : on applique la même redirection three → three-legacy ici. */
    optimizeDeps: {
      esbuildOptions: {
        plugins: [
          {
            name: 'newera-legacy-three-esbuild',
            setup(build) {
              build.onResolve({ filter: /^three$/ }, (args) => {
                if (!args.importer.includes('/node_modules/three-legacy/')) return undefined;
                return { path: resolve(process.cwd(), 'node_modules/three-legacy/build/three.module.js') };
              });
            }
          }
        ]
      }
    },
    build: {
      outDir: 'build',
      rollupOptions: {
        input: {
          main: resolve(process.cwd(), 'index.html'),
          museum: resolve(process.cwd(), 'musee/index.html'),
          collection: resolve(process.cwd(), 'collection/index.html'),
          orbital: resolve(process.cwd(), 'orbital/index.html'),
          gaia: resolve(process.cwd(), 'gaia/index.html'),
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
            if (id.includes('/node_modules/three-legacy/')) return 'three-legacy';
            if (id.includes('/node_modules/three/')) return 'three';
            return undefined;
          }
        }
      }
    }
  };
};
