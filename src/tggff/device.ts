/** Comportements propres à l'application Android : manette, bouton retour, sauvegarde, noms français */
import './theme.css'
import { activeModalStack, hideCurrentModal, miscUiState, showModal } from '../globalState'
import { saveServer } from '../flyingSquidUtils'
import { gamepadUiCursorState } from '../react/GamepadUiCursor'
import { options } from '../optionsStorage'

// #region Manette : la croix directionnelle saute de bouton en bouton dans les menus (stick = curseur, A = valider, B = retour)
const directions: Record<string, [number, number]> = { Up: [0, -1], Down: [0, 1], Left: [-1, 0], Right: [1, 0] }
const selector = 'button:not(:disabled), input, select, [role="button"], [tabindex="0"]'
let focused: HTMLElement | null = null

const inMenu = () => !miscUiState.gameLoaded || activeModalStack.length > 0

const clickableElements = () => [...document.querySelectorAll<HTMLElement>(selector)].filter(el => {
  const r = el.getBoundingClientRect()
  if (r.width < 4 || r.height < 4) return false
  const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  return top === el || el.contains(top)
})

const moveFocus = ([dx, dy]: [number, number]) => {
  const x = gamepadUiCursorState.x / 100 * window.innerWidth
  const y = gamepadUiCursorState.y / 100 * window.innerHeight
  let best: HTMLElement | undefined
  let bestScore = Infinity
  for (const el of clickableElements()) {
    const r = el.getBoundingClientRect()
    const cx = r.x + r.width / 2 - x
    const cy = r.y + r.height / 2 - y
    const forward = cx * dx + cy * dy
    if (forward < 8) continue
    const score = forward + Math.abs(cx * dy - cy * dx) * 2.5
    if (score < bestScore) {
      best = el
      bestScore = score
    }
  }
  if (!best) return
  focused?.classList.remove('tg-focus')
  focused = best
  best.classList.add('tg-focus')
  best.scrollIntoView({ block: 'nearest' })
  const r = best.getBoundingClientRect()
  gamepadUiCursorState.x = (r.x + r.width / 2) / window.innerWidth * 100
  gamepadUiCursorState.y = (r.y + r.height / 2) / window.innerHeight * 100
}

const pressed = new Set<number>()
const dpad = ['Up', 'Down', 'Left', 'Right']
const pollDpad = () => {
  if (!navigator.getGamepads) return
  for (const pad of navigator.getGamepads()) {
    if (!pad) continue
    for (const [i, name] of dpad.entries()) {
      const index = 12 + i
      if (!pad.buttons[index]?.pressed) {
        pressed.delete(index)
      } else if (!pressed.has(index)) {
        pressed.add(index)
        miscUiState.usingGamepadInput = true
        if (inMenu()) moveFocus(directions[name])
      }
    }
    if (pad.buttons.some(b => b.pressed)) miscUiState.usingGamepadInput = true
  }
}
let padTimer: number | undefined
window.addEventListener('gamepadconnected', () => { padTimer ??= window.setInterval(pollDpad, 60) })
window.addEventListener('touchstart', () => {
  miscUiState.usingGamepadInput = false
  focused?.classList.remove('tg-focus')
}, { passive: true })
// #endregion

// #region Bouton retour d'Android (appelé par MainActivity). Renvoie false quand il faut quitter l'application.
const blocking = new Set(['app-status', 'death-screen'])
;(window as any).tggffBack = () => {
  const top = activeModalStack.at(-1)?.reactType
  if (top) {
    if (!blocking.has(top)) hideCurrentModal()
    return true
  }
  if (miscUiState.gameLoaded) {
    showModal({ reactType: 'pause-screen' })
    return true
  }
  return false
}
// #endregion

// sauvegarde régulière : Android peut fermer l'application sans prévenir (en plus de la sauvegarde à la mise en arrière-plan)
setInterval(() => {
  if (miscUiState.gameLoaded && localServer) void saveServer(true)
}, 30_000)

window.addEventListener('contextmenu', e => e.preventDefault())

// #region Noms des blocs et objets en français (fr_fr.json est téléchargé pendant la compilation)
let french: Record<string, string> | null = null
const applyFrench = () => {
  const data = (window as any).loadedData
  if (!french || !data) return
  Object.assign(data.language, french)
  for (const [kind, list] of [['block', data.blocksArray], ['item', data.itemsArray], ['entity', data.entitiesArray]] as const) {
    for (const entry of list ?? []) {
      entry.displayName = french[`${kind}.minecraft.${entry.name}`] ?? french[`block.minecraft.${entry.name}`] ?? entry.displayName
    }
  }
}
void fetch('./fr_fr.json').then(async r => (r.ok ? r.json() : null)).then(json => {
  french = json
  applyFrench()
}).catch(() => {})
customEvents.on('mineflayerBotCreated', () => {
  applyFrench()
  bot.once('inject_allowed', applyFrench)
})
// #endregion

// #region Confort mobile : sauvegarde en quittant, vibrations, pas de menu/zoom parasite
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && miscUiState.gameLoaded && localServer) void saveServer(true)
})
window.addEventListener('pagehide', () => {
  if (miscUiState.gameLoaded && localServer) void saveServer(true)
})

const vibrate = (ms: number | number[]) => {
  try {
    if (options.touchVibration !== false) navigator.vibrate?.(ms)
  } catch {}
}
document.addEventListener('touchstart', e => {
  const t = e.target as HTMLElement | null
  if (t?.closest?.('button:not(:disabled), [role="button"], .tg-btn, [class*="touch"], [class*="movement_joystick"]')) vibrate(8)
}, { capture: true, passive: true })
customEvents.on('mineflayerBotCreated', () => {
  let last = 20
  bot.on('health', () => {
    if (bot.health < last) vibrate(bot.health <= 0 ? [60, 40, 120] : 35)
    last = bot.health
  })
})
// #endregion
