import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'
import { resolveScormLaunch, gatewayFrameSource } from './src/utils/scormIsolation.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const staging = process.env.LMS_STAGING_BUILD === '1'
  const envDir = staging ? process.env.LMS_STAGING_ENV_DIR : undefined
  const env = { ...loadEnv(mode, envDir || process.cwd(), 'VITE_'), ...process.env }
  if (env.VITE_SCORM_GATEWAY_ORIGIN && env.VITE_SCORM_PLAYER_ORIGIN) throw new Error('Escolha gateway privado ou player estático, sem combinar os modos.')
  const gatewaySource = env.VITE_SCORM_GATEWAY_ORIGIN ? gatewayFrameSource(env.VITE_SCORM_GATEWAY_ORIGIN,
    env.VITE_SCORM_LMS_ORIGIN || 'https://lms.iaclube.help', env.VITE_API_URL || 'http://127.0.0.1:8000') : null
  const player = env.VITE_SCORM_PLAYER_ORIGIN ? resolveScormLaunch({
    scormPath: '/scorm/configuration-check/index.html',
    appUrl: env.VITE_SCORM_LMS_ORIGIN || 'https://lms.iaclube.help',
    apiUrl: env.VITE_API_URL || 'http://127.0.0.1:8000',
    playerOrigin: env.VITE_SCORM_PLAYER_ORIGIN,
  }) : null
  return {
  plugins: [react(), {
    name: 'scorm-frame-origin-policy',
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        if ((!player && !gatewaySource) || context.path !== '/index.html') return []
        // Não permitir 'self': um SCO B não pode navegar o wrapper de volta
        // para sua cópia estática ainda existente na origem A do LMS.
        return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: `frame-src ${gatewaySource || player.playerOrigin}; object-src 'none'; base-uri 'self'` }, injectTo: 'head-prepend' }]
      },
    },
  }],
  // Homologacao nunca incorpora public/scorm nem arquivos .env locais.
  publicDir: staging ? false : 'public',
  envDir,
  build: {
    rolldownOptions: {
      input: { app: 'index.html', scormPlayer: 'scorm-player.html' },
    },
  },
  }
})
