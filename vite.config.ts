import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
/**
 * Vite config: sets dev server host/port.
 * - Host "::" to bind IPv6/IPv4 on Windows.
 * - Port 8081 to avoid conflict with other services using 8080.
 */
export default defineConfig(({ mode }) => {
  // ID do build embutido no bundle (verdade absoluta sobre qual código está
  // executando — usado para detectar deploy novo e invalidar cache do navegador).
  // Formato curto MMDD-HHMM para caber em selos de diagnóstico.
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const buildId = `${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const buildTs = now.getTime();

  // Publica um version.json no dist para o frontend detectar novos deploys
  // sem depender de bump manual de versão.
  const emitVersionJsonPlugin: Plugin = {
    name: 'emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(
          {
            build_id: buildId,
            build_ts: buildTs,
            built_at: now.toISOString(),
          },
          null,
          2
        ),
      });
    },
  };

  return {
  server: {
    host: "::",
    port: 2000,
    strictPort: false,
  },
  build: {
    // pt-BR: Ajusta aviso de tamanho e cria chunks menores para vendors.
    // en-US: Adjusts warning limit and creates smaller vendor chunks.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('/react')) return 'react';
            if (id.includes('zod')) return 'validation';
            if (id.includes('@hookform')) return 'forms';
            if (id.includes('lucide-react')) return 'icons';
          }
        },
      },
    },
  },
  plugins: [
    react(),
    emitVersionJsonPlugin,
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
    __BUILD_TS__: JSON.stringify(buildTs),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  };
});
