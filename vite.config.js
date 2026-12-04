import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Homologacao nunca incorpora public/scorm nem arquivos .env locais.
  publicDir: process.env.LMS_STAGING_BUILD === '1' ? false : 'public',
  envDir: process.env.LMS_STAGING_BUILD === '1' ? process.env.LMS_STAGING_ENV_DIR : undefined,
})
