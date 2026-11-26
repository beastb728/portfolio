import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    // shown in the footer as "Updated …"; set when the site is built, not when it is visited
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
});
