import { resolve } from 'node:path';

export default {
  build: {
    lib: {
      entry: resolve(process.cwd(), 'src/index.js'),
      name: 'LithaCoffeeLoader',
      fileName: 'litha-coffee-loader',
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      // zero runtime dependencies: nothing is external, nothing is bundled in
      output: { exports: 'named' },
    },
    minify: 'esbuild',
    target: 'es2019',
    emptyOutDir: true,
  },
};
