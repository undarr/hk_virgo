import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { webImage } from './src/web/art.js'

// Emit only one copy of each public asset. Never transcode the film or modify
// the original artwork. Development still serves the source PNGs directly.
function webArtwork() {
  return {
    name: 'hkvirgo-web-artwork',
    apply: 'build',
    async buildStart() {
      const { default: sharp } = await import('sharp')
      const files = await readdir('public', { recursive: true, withFileTypes: true })
      for (const entry of files) {
        if (!entry.isFile() || entry.name.startsWith('.')) continue
        const path = join(entry.parentPath, entry.name)
        const name = path.replaceAll('\\', '/').slice('public/'.length)
        const fileName = webImage(name)
        const source = name === fileName
          ? await readFile(path)
          : name === 'journey/cinema-study.png'
            ? await sharp(path).resize({width:1080,withoutEnlargement:true}).webp({quality:84}).toBuffer()
            : await sharp(path).webp({ quality: 91, alphaQuality: 100, smartSubsample: true }).toBuffer()
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), webArtwork()],
  base: '/',
  build: { copyPublicDir: false },
})
