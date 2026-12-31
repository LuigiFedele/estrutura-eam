import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    // Instalável na tela inicial e funcionando sem internet.
    VitePWA({
      registerType: 'autoUpdate',
      // Só registra: a versão nova entra na próxima abertura, sem recarregar no meio do uso.
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Estrutura EAM',
        short_name: 'Estrutura EAM',
        description: 'Cadastro de sistemas, posições e ativos para o EAM',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#f3f8f8',
        theme_color: '#004b49',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
