// Télécharge les noms français des blocs et objets depuis les serveurs officiels, pendant la compilation.
// Sans réseau, le jeu fonctionne quand même (noms en anglais).
import fs from 'node:fs'

const output = process.argv[2] ?? 'dist/fr_fr.json'
const get = async url => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  return response.json()
}

try {
  const manifest = await get('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')
  const version = await get(manifest.versions.find(v => v.id === manifest.latest.release).url)
  const index = await get(version.assetIndex.url)
  const { hash } = index.objects['minecraft/lang/fr_fr.json']
  const lang = await get(`https://resources.download.minecraft.net/${hash.slice(0, 2)}/${hash}`)
  fs.writeFileSync(output, JSON.stringify(lang))
  console.log(`${Object.keys(lang).length} textes français écrits dans ${output}`)
} catch (err) {
  console.warn(`Noms français non téléchargés : ${err.message}`)
}
