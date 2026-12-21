/** Traduction française de l'interface : window.translateText + observation du DOM (le code d'origine est en anglais) */
import fr from './fr.json'

const dictionary = fr as Record<string, string>
const patterns: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^Starting loading world (.+)$/, m => `Chargement du monde ${m[1]}`],
  [/^Loading (.+) data$/, m => `Chargement des données ${m[1]}`],
  [/^Downloading (.+) data$/, m => `Téléchargement des données ${m[1]}`],
  [/^Downloading (.+)$/, m => `Téléchargement : ${translate(m[1]!)}`],
  [/^Loading (.+)$/, m => `Chargement : ${translate(m[1]!)}`],
  [/^Saving (.+)$/, m => `Sauvegarde : ${translate(m[1]!)}`],
  [/^Connecting to (.+)$/, m => `Connexion à ${m[1]}`],
]

export function translate (text: string): string {
  if (typeof text !== 'string') return text
  const key = text.trim()
  if (!key) return text
  const wrap = (value: string) => text.replace(key, () => value)
  // numéro de version de la bibliothèque d'inventaire : inutile au joueur
  if (/^INV \d+\.\d+/.test(key)) return ''
  const direct = dictionary[key]
  if (direct !== undefined) return wrap(direct)
  // « Libellé: valeur » et « Libellé... »
  const pair = /^([^:]{2,40}): (.+)$/.exec(key)
  if (pair && dictionary[pair[1]!]) return wrap(`${dictionary[pair[1]!]} : ${dictionary[pair[2]!] ?? pair[2]}`)
  const dots = /^(.+?)(\.\.\.|…)$/.exec(key)
  if (dots && dictionary[dots[1]!]) return wrap(`${dictionary[dots[1]!]}…`)
  for (const [regex, format] of patterns) {
    const match = regex.exec(key)
    if (match) return wrap(format(match))
  }
  return text
}

// texte écrit par les joueurs ou les serveurs : ne jamais le toucher
const skip = 'input, textarea, script, style, [data-tg-raw], .chat-wrapper, #next-console-root'

const translateNode = (node: Node) => {
  if (node.nodeType === Node.TEXT_NODE) {
    const value = node.nodeValue
    if (!value || node.parentElement?.closest(skip)) return
    const result = translate(value)
    if (result !== value) node.nodeValue = result
    return
  }
  if (!(node instanceof Element)) return
  for (const attribute of ['placeholder', 'title', 'aria-label']) {
    const value = node.getAttribute(attribute)
    if (!value) continue
    const result = translate(value)
    if (result !== value) node.setAttribute(attribute, result)
  }
  for (const child of node.childNodes) translateNode(child)
}

window.translateText = translate
new MutationObserver(mutations => {
  for (const mutation of mutations) {
    if (mutation.type === 'childList') {
      for (const node of mutation.addedNodes) translateNode(node)
    } else {
      translateNode(mutation.target)
    }
  }
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] })
