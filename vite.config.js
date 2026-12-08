import { defineConfig } from 'vite';
// base './' = jalur relatif, jadi build berjalan di GitHub Pages (https://user.github.io/nama-repo/) maupun di domain sendiri.
export default defineConfig({ base: './', build: { target: 'es2020' } });
