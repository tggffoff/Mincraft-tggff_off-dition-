import { useEffect } from 'react'
import { useSnapshot } from 'valtio'
import { creatingWorldState } from '../react/CreateWorld'
import Layer from './Layer'

const gameModes = [['survival', 'Survie'], ['creative', 'Créatif']]
const worldTypes = [['default', 'Normal'], ['flat', 'Plat'], ['empty', 'Vide'], ['nether', 'Nether']]

interface Props {
  cancelClick: () => void
  createClick: () => void
  versions: Array<{ version: any, label: any }>
  defaultVersion: string
  existingWorldNames: () => Promise<string[]>
}

export default ({ cancelClick, createClick, versions, defaultVersion, existingWorldNames }: Props) => {
  const { title, type, version, gameMode, seed } = useSnapshot(creatingWorldState)

  useEffect(() => {
    Object.assign(creatingWorldState, { version: defaultVersion, gameMode: 'survival', type: 'default', seed: '', plugins: [], title: 'Mon monde' })
    void existingWorldNames().then(names => {
      if (creatingWorldState.title !== 'Mon monde') return
      const taken = new Set(names.map(n => n.toLowerCase()))
      let i = 2
      let name = 'Mon monde'
      while (taken.has(name.toLowerCase())) name = `Mon monde ${i++}`
      creatingWorldState.title = name
    })
  }, [])

  const choices = (values: string[][], current: string, pick: (value: string) => void) => <div className='tg-choices'>
    {values.map(([value, label]) => <button type='button' key={value} className={`tg-btn ${current === value ? 'tg-primary' : ''}`} aria-pressed={current === value} onClick={() => pick(value)}>{label}</button>)}
  </div>

  return <Layer className='tg-bg tg-dim'>
    <header className='tg-header'>
      <button type='button' className='tg-btn tg-dark' aria-label='Retour' onClick={cancelClick}>‹</button>
      <h1>Créer un monde</h1>
      <span className='tg-header-spacer' />
    </header>
    <div className='tg-body'>
      <nav className='tg-side'>
        <button type='button' className='tg-btn tg-primary' data-test-id='create-confirm' disabled={!title.trim()} onClick={createClick}>Créer</button>
        <button type='button' className='tg-btn tg-dark' onClick={cancelClick}>Annuler</button>
      </nav>
      <div className='tg-panel'>
        <label className='tg-field'>Nom du monde
          <input className='tg-input' value={title} maxLength={32} enterKeyHint='done' onChange={e => { creatingWorldState.title = e.target.value }} />
        </label>
        <div className='tg-field'>Mode de jeu{choices(gameModes, gameMode, v => { creatingWorldState.gameMode = v })}</div>
        <div className='tg-field'>Type de monde{choices(worldTypes, type, v => { creatingWorldState.type = v })}</div>
        <label className='tg-field'>Graine (vide = au hasard)
          <input className='tg-input' value={seed} enterKeyHint='done' onChange={e => { creatingWorldState.seed = e.target.value }} />
        </label>
        <label className='tg-field'>Version
          <select className='tg-input' value={version || defaultVersion} onChange={e => { creatingWorldState.version = e.target.value }}>
            {versions.map(v => <option key={v.version} value={v.version}>{v.version}</option>)}
          </select>
        </label>
      </div>
    </div>
  </Layer>
}
