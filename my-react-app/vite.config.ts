import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    // The admin page (/admin) runs only on your own computer (npm run dev),
    // with no login: it uses SUPABASE_SERVICE_ROLE_KEY from .env. That key can
    // change anything in the database, so it is passed in only by the dev
    // server and is never put into a build (npm run build gets '').
    __ADMIN_KEY__: JSON.stringify(command === 'serve' ? loadEnv(mode, process.cwd(), '').SUPABASE_SERVICE_ROLE_KEY ?? '' : ''),
  },
}));
