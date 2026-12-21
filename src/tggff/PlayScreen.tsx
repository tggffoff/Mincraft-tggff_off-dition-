import { hideCurrentModal, showModal } from '../globalState'
import { openFilePicker } from '../browserfs'
import icon from '../../assets/tggff/icon.png'
import Layer from './Layer'
import type { WorldProps } from '../react/Singleplayer'

interface Props {
  worlds: WorldProps[] | null
  error: string
  brokenCount: number
  onPlay: (name: string) => void
  onDelete: (name: string) => void
  onRemoveBroken: () => void
}

const formatDate = (time?: number) => (time ? new Date(time).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Nouveau')
const formatSize = (size?: number) => (size ? `${(size / 1024 / 1024).toFixed(1).replace('.', ',')} Mo` : '')

export default ({ worlds, error, brokenCount, onPlay, onDelete, onRemoveBroken }: Props) => {
  return <Layer className='tg-bg tg-dim'>
    <header className='tg-header'>
      <button type='button' className='tg-btn tg-dark' aria-label='Retour' onClick={() => hideCurrentModal()}>‹</button>
      <h1>Jouer</h1>
      <span className='tg-header-spacer' />
    </header>
    <div className='tg-body'>
      <nav className='tg-side'>
        <button type='button' className='tg-btn tg-primary' data-test-id='create-world' onClick={() => showModal({ reactType: 'create-world' })}>+ Créer un monde</button>
        <button type='button' className='tg-btn' onClick={() => showModal({ reactType: 'serversList' })}>Serveurs</button>
        <button type='button' className='tg-btn' onClick={() => openFilePicker()}>Importer (.zip)</button>
      </nav>
      <div className='tg-panel'>
        {error && <div className='tg-empty'>Impossible de lire les mondes : {error}</div>}
        {!error && worlds === null && <div className='tg-empty'>Chargement des mondes…</div>}
        {!error && worlds?.length === 0 && <div className='tg-empty'>Aucun monde pour l'instant.<br />Touche « Créer un monde » pour commencer.</div>}
        {worlds?.map(world => <div className='tg-world' key={world.name}>
          <button type='button' className='tg-btn tg-world-play' onClick={() => onPlay(world.name)}>
            <img src={world.iconSrc ?? icon} alt='' />
            <span className='tg-world-text' data-tg-raw>
              <b>{world.title}</b>
              <small>{formatDate((world as { lastModified?: number }).lastModified ?? world.lastPlayed)} {formatSize(world.size)}</small>
            </span>
          </button>
          <button type='button' className='tg-btn tg-danger' aria-label={`Supprimer ${world.title}`} onClick={() => onDelete(world.name)}>✕</button>
        </div>)}
        {brokenCount > 0 && <button type='button' className='tg-btn tg-danger' onClick={onRemoveBroken}>Supprimer les mondes abîmés ({brokenCount})</button>}
      </div>
    </div>
  </Layer>
}
