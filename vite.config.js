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
