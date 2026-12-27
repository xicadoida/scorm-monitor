// Compila somente fixtures locais. Não copia public/scorm nem lê .env do projeto.
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync, existsSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const root = fileURLToPath(new URL('..', import.meta.url))
const output = resolve(process.argv[2])
const parent = realpathSync(dirname(output))
const insideRoot = relative(realpathSync(root), parent)
if (existsSync(output) || !isAbsolute(process.argv[2]) ||
    insideRoot === '' || (insideRoot !== '..' && !insideRoot.startsWith(`..${sep}`) && !isAbsolute(insideRoot))) {
  throw new Error('Informe saída nova fora do checkout para os fixtures de regressão.')
}

await build({
  root,
  configFile: false,
  plugins: [react()],
  publicDir: false,
  envDir: parent,
  mode: 'test',
  build: {
    outDir: output,
    emptyOutDir: false,
    rolldownOptions: {
      input: {
        login: resolve(root, 'tests/frontend/fixtures/login.html'),
        courses: resolve(root, 'tests/frontend/fixtures/course-code.html'),
        coursePlanning: resolve(root, 'tests/frontend/fixtures/course-planning.html'),
        admin: resolve(root, 'tests/frontend/fixtures/admin-access.html'),
        isolation: resolve(root, 'tests/frontend/fixtures/scorm-isolation.html'),
        scormPlayer: resolve(root, 'scorm-player.html'),
        gateway: resolve(root, 'tests/frontend/fixtures/scorm-gateway.html'),
        gatewayPlayer: resolve(root, 'tests/frontend/fixtures/gateway-player.html'),
      },
    },
  },
})
// Apenas pacotes sintéticos da suíte; nunca copiar public/scorm.
cpSync(resolve(root, 'tests/frontend/fixtures/scorm'), resolve(output, 'scorm'), { recursive: true })
