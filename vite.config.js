import { resolve } from 'node:path';

export default {
  base: process.env.VERCEL ? '/' : '/3d-portfolio/',
  build: {
    outDir: 'build',
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        museum: resolve(process.cwd(), 'musee/index.html')
      }
    }
  }
};
