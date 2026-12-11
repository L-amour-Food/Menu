import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Écran = Chromecast / TV à navigateur ancien : on abaisse la cible (?? et ?. réécrits, inset, etc.).
  // En dessous de Chrome 61 / Safari 11, type="module" n'existe pas : il faudrait @vitejs/plugin-legacy.
  build: { target: ['es2017', 'chrome61', 'safari11'] },
})
