import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

// The UI runs on Vite's port; every /v1 request is forwarded to the task service.
// So the browser talks to one address and the backend needs no CORS setup.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/v1': 'http://localhost:3000',
    },
  },
});
