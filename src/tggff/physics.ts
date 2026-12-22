/* eslint-disable */
// Physique ajoutée au serveur local (flying-squid ne gère ni TNT, ni feu, ni sable qui tombe, ni eau qui coule).
// Tout est branché sur le serveur de jeu via installPhysics(server).
import { Vec3 } from 'vec3'

const DIRS = [new Vec3(1, 0, 0), new Vec3(-1, 0, 0), new Vec3(0, 0, 1), new Vec3(0, 0, -1), new Vec3(0, 1, 0), new Vec3(0, -1, 0)]
const HORIZ = DIRS.slice(0, 4)
const FACING: Record<string, Vec3> = {
  north: new Vec3(0, 0, -1),
  south: new Vec3(0, 0, 1),
  east: new Vec3(1, 0, 0),
  west: new Vec3(-1, 0, 0),
}
const DT = 0.05

const WOOD = '(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo)'
const FLAMMABLE = new RegExp(
  `^(${WOOD}_(planks|log|wood|leaves|stairs|slab|fence|fence_gate|door|trapdoor|sign|wall_sign|button|pressure_plate)|stripped_${WOOD}_(log|wood)|[a-z_]+_wool|[a-z_]+_carpet|hay_block|bookshelf|vine|short_grass|grass|tall_grass|fern|large_fern|dead_bush|coal_block|dried_kelp_block|scaffolding|bamboo)$`
)
const FALLING_NAMES = /^(sand|red_sand|gravel|suspicious_sand|suspicious_gravel|anvil|chipped_anvil|damaged_anvil|dragon_egg|[a-z_]+_concrete_powder)$/
const FLOOR_SUPPORTED = new RegExp(
  '^(torch|soul_torch|dandelion|poppy|blue_orchid|allium|azure_bluet|red_tulip|orange_tulip|white_tulip|pink_tulip|oxeye_daisy|cornflower|lily_of_the_valley|wither_rose|torchflower|sunflower|lilac|rose_bush|peony|short_grass|grass|tall_grass|fern|large_fern|dead_bush|[a-z_]+_sapling|red_mushroom|brown_mushroom|wheat|carrots|potatoes|beetroots|sugar_cane|rail|powered_rail|detector_rail|activator_rail|[a-z_]+_pressure_plate|[a-z_]+_carpet|snow|(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo|crimson|warped)_sign|[a-z_]+_banner)$'
)
const WALL_SUPPORTED = /^(wall_torch|soul_wall_torch|ladder|[a-z_]+_wall_sign|[a-z_]+_wall_banner)$/
const DROPS_SELF = /(torch|tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily_of_the_valley|wither_rose|torchflower|sunflower|lilac|rose_bush|peony|sapling|mushroom|rail|pressure_plate|carpet|ladder|sign|banner)/
// ces blocs sont déjà gérés par le module redstone du serveur : on ne remplace pas leurs gestionnaires
const REDSTONE_OWNED = new Set(['redstone_torch', 'unlit_redstone_torch', 'redstone_wire', 'powered_repeater', 'unpowered_repeater', 'redstone_wall_torch', 'redstone_lamp', 'lit_redstone_lamp'])

export const installPhysics = (serv: any) => {
  if (!serv || serv.__tggffPhysics) return
  serv.__tggffPhysics = true
  const mcData = serv.mcData
  const byName = mcData.blocksByName
  const flat = serv.supportFeature('theFlattening')
  const log = (...a: any[]) => { try { serv.info?.(`[tggff] ${a.join(' ')}`) } catch {} }

  const blk = (world: any, p: Vec3) => {
    try {
      return world.sync.getBlock(p)
    } catch {
      return null
    }
  }
  const minY = (world: any) => world.minY ?? world.min_y ?? (flat ? -64 : 0)
  const isAir = (b: any) => !b || b.type === 0 || /(^|_)air$/.test(b.name)
  const isFluid = (b: any) => b && (b.name === 'water' || b.name === 'lava')
  const solid = (b: any) => b && b.boundingBox === 'block'
  const setState = (world: any, p: Vec3, stateId: number) => { void serv.setBlock(world, p, stateId).catch?.(() => { }) }
  const setName = (world: any, p: Vec3, name: string) => {
    const info = byName[name]
    if (!info) return
    setState(world, p, flat ? info.defaultState : info.id << 4)
  }
  const safe = <T extends (...a: any[]) => any>(fn: T): T => ((...a: any[]) => {
    try {
      const r = fn(...a)
      if (r && typeof r.catch === 'function') return r.catch((e: any) => { console.warn('[tggff physics]', e) })
      return r
    } catch (e) {
      console.warn('[tggff physics]', e)
      return false
    }
  }) as T
  const onUpdate = (name: string, handler: any) => {
    if (!byName[name]) return
    try { serv.onBlockUpdate(name, safe(handler)) } catch (e) { console.warn('[tggff physics] onBlockUpdate', name, e) }
  }
  const play = (sound: string, world: any, pos: Vec3, extra: any = {}) => {
    try { serv.playSound(sound, world, pos, extra) } catch {}
  }

  // Moins de mises à jour de blocs par tick : évite les saccades sur téléphone (10000 par défaut)
  serv.MAX_UPDATES_PER_TICK = 600

  // ------------------------------------------------------------------ TNT
  const primed = new Set<any>()
  const prime = async (world: any, p: Vec3, fuse = 80, kick = false) => {
    const cur = blk(world, p)
    if (!cur || cur.name !== 'tnt') return
    await serv.setBlock(world, p, 0)
    const pos = p.offset(0.5, 0, 0.5)
    let entity: any
    try {
      entity = serv.spawnPlain?.(['tnt', 'primed_tnt', 'tnt_primed'], world, pos.clone(), new Vec3(0, 0, 0), { id: 0 }, 0.98)
    } catch (e) { console.warn('[tggff physics] spawn tnt', e) }
    primed.add({
      entity, world, pos: pos.clone(), ticks: 0, fuse,
      vy: kick ? 4 + Math.random() * 3 : 0,
      vx: kick ? (Math.random() - 0.5) * 5 : 0,
      vz: kick ? (Math.random() - 0.5) * 5 : 0,
    })
    play('entity.tnt.primed', world, pos)
    play('random.fuse', world, pos)
  }

  const explodeBase = serv.explode
  if (explodeBase && byName.tnt) {
    serv.explode = async (world: any, pos: Vec3, power: number, opts: any = {}) => {
      try {
        if (opts?.breakBlocks !== false) {
          const r = Math.ceil(power)
          const cx = Math.floor(pos.x), cy = Math.floor(pos.y), cz = Math.floor(pos.z)
          const list: Vec3[] = []
          for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
            if (dx * dx + dy * dy + dz * dz > power * power) continue
            const p = new Vec3(cx + dx, cy + dy, cz + dz)
            const b = blk(world, p)
            if (b && b.name === 'tnt') list.push(p)
          }
          // réaction en chaîne : les TNT touchés s'allument avec une mèche courte
          for (const p of list) await prime(world, p, 10 + Math.floor(Math.random() * 20), true)
        }
      } catch (e) { console.warn('[tggff physics] chain', e) }
      return explodeBase(world, pos, power, opts)
    }
  }

  const heldOf = (player: any) => player.inventory?.slots?.[36 + player.heldItemSlot]
  if (byName.tnt) {
    try {
      serv.onBlockInteraction('tnt', safe(({ block, player }: any) => {
        const held = heldOf(player)
        if (!held || (held.name !== 'flint_and_steel' && held.name !== 'fire_charge')) return false
        void prime(player.world, block.position)
        if (held.name === 'fire_charge' && player.gameMode !== 1) {
          held.count--
          player.inventory.updateSlot(36 + player.heldItemSlot, held.count > 0 ? held : null)
        }
        return true
      }))
    } catch (e) { console.warn('[tggff physics] tnt interaction', e) }
  }
  // la boule de feu se pose comme du feu
  if (mcData.itemsByName.fire_charge && byName.fire) {
    try { serv.onItemPlace('fire_charge', () => ({ id: byName.fire.id, data: 0 }), false) } catch {}
  }

  serv.on('tick', safe(() => {
    for (const t of [...primed]) {
      t.ticks++
      const gone = t.entity && !serv.entities[t.entity.id]
      if (gone) { primed.delete(t); continue }
      // petite chute + rebond d'allumage
      t.vy -= 22 * DT
      let moved = false
      const nx = t.pos.x + t.vx * DT
      const nz = t.pos.z + t.vz * DT
      const bx = blk(t.world, new Vec3(Math.floor(nx), Math.floor(t.pos.y + 0.2), Math.floor(nz)))
      if (bx && !solid(bx) && (nx !== t.pos.x || nz !== t.pos.z)) { t.pos.x = nx; t.pos.z = nz; moved = true } else { t.vx = 0; t.vz = 0 }
      let ny = t.pos.y + t.vy * DT
      if (t.vy <= 0) {
        const under = blk(t.world, new Vec3(Math.floor(t.pos.x), Math.floor(ny), Math.floor(t.pos.z)))
        if (under && solid(under)) { ny = Math.floor(ny) + 1; t.vy = 0; t.vx *= 0.5; t.vz *= 0.5 }
      }
      if (ny !== t.pos.y) { t.pos.y = ny; moved = true }
      if (moved && t.entity) t.entity.sendPosition(t.pos.clone(), t.vy === 0).catch(() => { })
      if (t.ticks >= t.fuse) {
        primed.delete(t)
        try { t.entity?.destroy() } catch {}
        void serv.explode(t.world, t.pos.offset(0, 0.06, 0), 4, {})
      }
    }
  }))

  // ------------------------------------------------------------------ feu
  const fires = new Map<string, { world: any, p: Vec3, ttl: number }>()
  const fireKey = (world: any, p: Vec3) => `${world.name ?? world.worldName ?? 'w'}:${p.x},${p.y},${p.z}`
  const fireState = byName.fire ? (flat ? byName.fire.defaultState : byName.fire.id << 4) : 0
  onUpdate('fire', async (world: any, block: any) => {
    const p = block.position
    const k = fireKey(world, p)
    if (!fires.has(k)) {
      if (fires.size > 250) { setState(world, p, 0); return false }
      fires.set(k, { world, p: p.clone(), ttl: 60 + Math.floor(Math.random() * 90) })
    }
    // allumer une TNT voisine tout de suite
    for (const d of DIRS) {
      const n = blk(world, p.plus(d))
      if (n && n.name === 'tnt') void prime(world, p.plus(d))
    }
    return false
  })
  serv.on('tick', safe((_d: any, count: number) => {
    if (count % 10 !== 0 || fires.size === 0) return
    for (const [k, f] of [...fires]) {
      const here = blk(f.world, f.p)
      if (!here || here.name !== 'fire') { fires.delete(k); continue }
      f.ttl -= 10
      let wet = false
      for (const d of DIRS) {
        const n = blk(f.world, f.p.plus(d))
        if (!n) continue
        if (isFluid(n) && n.name === 'water') wet = true
        else if (n.name === 'tnt') void prime(f.world, f.p.plus(d))
        else if (FLAMMABLE.test(n.name) && Math.random() < 0.12) {
          // le bloc inflammable brûle et devient du feu
          setState(f.world, f.p.plus(d), fireState)
        }
      }
      if (wet || f.ttl <= 0) { fires.delete(k); setState(f.world, f.p, 0) }
    }
  }))

  // ------------------------------------------------------------------ blocs qui tombent (sable, gravier, béton en poudre, enclume)
  const falling = new Set<any>()
  const startFall = async (world: any, p: Vec3) => {
    const b = blk(world, p)
    if (!b || !FALLING_NAMES.test(b.name)) return
    if (falling.size >= 100) { serv.updateBlock(world, p, serv.tickCount, serv.tickCount + 20); return }
    const stateId = flat ? b.stateId : (b.type | (b.metadata << 12))
    await serv.setBlock(world, p, 0)
    const pos = p.offset(0.5, 0, 0.5)
    let entity: any
    try {
      entity = serv.spawnPlain?.(['falling_block', 'fallingblock'], world, pos.clone(), new Vec3(0, 0, 0), { id: stateId }, 0.98)
    } catch (e) { console.warn('[tggff physics] spawn falling', e) }
    falling.add({ entity, world, pos: pos.clone(), vy: 0, stateId, name: b.name })
  }
  for (const name of Object.keys(byName).filter(n => FALLING_NAMES.test(n))) {
    onUpdate(name, async (world: any, block: any) => {
      const p = block.position
      const below = blk(world, p.offset(0, -1, 0))
      if (!below || p.y <= minY(world)) return false
      if (below.boundingBox === 'empty') await startFall(world, p)
      return false
    })
  }
  serv.on('tick', safe(() => {
    for (const f of [...falling]) {
      if (f.entity && !serv.entities[f.entity.id]) { falling.delete(f); continue }
      f.vy = Math.min(38, f.vy + 18 * DT * 1.0)
      let remaining = f.vy * DT
      let landed = false
      let frozen = false
      while (remaining > 1e-6) {
        const step = Math.min(0.4, remaining)
        remaining -= step
        const ny = f.pos.y - step
        const cell = new Vec3(Math.floor(f.pos.x), Math.floor(ny), Math.floor(f.pos.z))
        const b = blk(f.world, cell)
        if (!b) { frozen = true; break }
        if (b.boundingBox !== 'empty') { f.pos.y = cell.y + 1; landed = true; break }
        f.pos.y = ny
        if (ny < minY(f.world) - 8) { falling.delete(f); try { f.entity?.destroy() } catch {}; frozen = true; break }
      }
      if (frozen) continue
      if (landed) {
        falling.delete(f)
        try { f.entity?.destroy() } catch {}
        const at = new Vec3(Math.floor(f.pos.x), Math.round(f.pos.y), Math.floor(f.pos.z))
        let stateId = f.stateId
        if (/_concrete_powder$/.test(f.name)) {
          const wet = [...HORIZ, DIRS[4]].some(d => blk(f.world, at.plus(d))?.name === 'water') || blk(f.world, at)?.name === 'water'
          const target = byName[f.name.replace('_powder', '')]
          if (wet && target) stateId = flat ? target.defaultState : target.id << 4
        }
        setState(f.world, at, stateId)
        play('dig.sand', f.world, at.offset(0.5, 0.5, 0.5), { pitch: 0.8 })
      } else if (f.entity) {
        f.entity.sendPosition(f.pos.clone(), false).catch(() => { })
      }
    }
  }))

  // ------------------------------------------------------------------ plantes / torches / échelles qui se cassent sans support
  const breakSupportless = (world: any, p: Vec3, name: string) => {
    setState(world, p, 0)
    if (DROPS_SELF.test(name) && serv.dropItem) {
      try { serv.dropItem(world, p.offset(0.5, 0.3, 0.5), name.replace(/^wall_/, '').replace(/_wall_/, '_').replace('soul_wall_torch', 'soul_torch'), 1) } catch {}
    }
  }
  const facingOf = (b: any): Vec3 | undefined => {
    try {
      const f = b.getProperties?.().facing
      return f ? FACING[f] : undefined
    } catch { return undefined }
  }
  for (const name of Object.keys(byName)) {
    if (REDSTONE_OWNED.has(name) || /hanging|^potted_/.test(name)) continue
    if (FALLING_NAMES.test(name) || name === 'fire' || name === 'water' || name === 'lava') continue
    if (FLOOR_SUPPORTED.test(name) && !/wall/.test(name)) {
      onUpdate(name, async (world: any, block: any) => {
        const p = block.position
        const props = (() => { try { return block.getProperties?.() ?? {} } catch { return {} } })()
        const below = blk(world, p.offset(0, -1, 0))
        if (!below) return false
        let ok = solid(below) || below.name === block.name
        if (props.half === 'upper') ok = below.name === block.name
        if (!ok) breakSupportless(world, p, block.name)
        return false
      })
    } else if (WALL_SUPPORTED.test(name)) {
      onUpdate(name, async (world: any, block: any) => {
        const p = block.position
        const dir = facingOf(block)
        if (!dir) return false
        const support = blk(world, p.minus(dir))
        if (support && !solid(support)) breakSupportless(world, p, block.name)
        return false
      })
    }
  }

  // ------------------------------------------------------------------ eau et lave qui coulent
  const makeFluid = (name: 'water' | 'lava', maxLevel: number, delay: number) => {
    const info = byName[name]
    if (!info || !flat) return
    const base = info.minStateId
    const lvl = (b: any) => b.stateId - base
    const same = (b: any) => b && b.name === name
    const open = (b: any) => b && b.boundingBox === 'empty' && !isFluid(b)
    onUpdate(name, async (world: any, block: any, fromTick: number, tick: number) => {
      const p = block.position
      if (name === 'lava') {
        // eau + lave = obsidienne (source) ou pierre (lave qui coule)
        const cur = blk(world, p)
        if (same(cur) && DIRS.some(d => blk(world, p.plus(d))?.name === 'water')) {
          setName(world, p, lvl(cur) === 0 ? 'obsidian' : 'cobblestone')
          play('random.fizz', world, p.offset(0.5, 0.5, 0.5))
          return false
        }
      }
      if (tick - fromTick < delay) { serv.updateBlock(world, p, fromTick, fromTick + delay); return false }
      const cur = blk(world, p)
      if (!same(cur)) return false
      const L = lvl(cur)
      const above = blk(world, p.offset(0, 1, 0))
      if (L !== 0) {
        // un fluide qui coule a besoin d'être alimenté
        let best = 99
        if (same(above)) best = 8
        else {
          for (const d of HORIZ) {
            const nb = blk(world, p.plus(d))
            if (!same(nb)) continue
            const nl = lvl(nb)
            const feed = nl >= 8 ? 1 : nl + 1
            if (feed <= maxLevel && feed < best) best = feed
          }
        }
        // un fluide qui coule ne reste que s'il est nourri par un voisin plus « haut » (sinon il se vide vite)
        if (L < 8 && best !== 8 && best > L) best = 99
        if (best === 99) { setState(world, p, 0); return false }
        if (best !== (L >= 8 ? 8 : L) && !(L >= 8 && best >= 8)) { setState(world, p, base + best); return false }
      }
      if (p.y <= minY(world)) return false
      const below = blk(world, p.offset(0, -1, 0))
      if (below && open(below)) { setState(world, p.offset(0, -1, 0), base + 8); return false }
      if (below && same(below) && lvl(below) !== 0 && lvl(below) < 8) { setState(world, p.offset(0, -1, 0), base + 8); return false }
      const eff = L >= 8 ? 0 : L
      if (eff + 1 > maxLevel) return false
      if (below && !solid(below) && !same(below) && !isAir(below)) return false
      for (const d of HORIZ) {
        const np = p.plus(d)
        const nb = blk(world, np)
        if (!nb) continue
        if (open(nb)) setState(world, np, base + eff + 1)
        else if (same(nb) && lvl(nb) > eff + 1 && lvl(nb) < 8) setState(world, np, base + eff + 1)
      }
      return false
    })
  }
  makeFluid('water', 7, 5)
  makeFluid('lava', 3, 30)

  log('physique chargée (TNT, feu, chute de blocs, supports, fluides)')
}
