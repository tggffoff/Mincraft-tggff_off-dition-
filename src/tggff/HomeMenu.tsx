import { useState } from 'react'
import { useSnapshot } from 'valtio'
import { openOptionsMenu, showModal } from '../globalState'
import { options } from '../optionsStorage'
import logo from '../../assets/tggff/logo.png'
import Layer from './Layer'

/** petit visage en blocs, dessiné pour ce jeu */
const Avatar = () => <svg viewBox='0 0 8 8' shapeRendering='crispEdges' aria-hidden='true'>
  <rect width='8' height='8' fill='#c9a0ff' /><rect width='8' height='3' fill='#2b1d57' /><rect y='3' width='1' height='2' fill='#2b1d57' />
  <rect x='7' y='3' width='1' height='2' fill='#2b1d57' /><rect x='1' y='4' width='2' height='1' fill='#0d081d' /><rect x='5' y='4' width='2' height='1' fill='#0d081d' />
  <rect x='3' y='6' width='2' height='1' fill='#0d081d' />
</svg>

export default () => {
  const { localUsername } = useSnapshot(options)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const valid = /^\w{3,16}$/.test(name)

  return <Layer className='tg-bg tg-home'>
    <img className='tg-logo' src={logo} alt='tggff_off Craft - tggff_off édition' />
    <div className='tg-home-menu'>
      <button type='button' className='tg-btn tg-primary' data-test-id='singleplayer-button' onClick={() => showModal({ reactType: 'singleplayer' })}>Jouer</button>
      <button type='button' className='tg-btn' onClick={() => openOptionsMenu('main')}>Paramètres</button>
    </div>
    <div className='tg-player'>
      <Avatar />
      <button type='button' className='tg-btn tg-dark' onClick={() => { setName(localUsername); setEditing(true) }}>✎ {localUsername}</button>
    </div>
    <div className='tg-version'>v1.0<br />Basé sur minecraft-web-client (MIT)<br />Non affilié à Mojang ni Microsoft</div>
    {editing && <div className='tg-layer tg-overlay tg-center' style={{ transform: 'none', justifyContent: 'flex-start', paddingTop: 16 }}>
      <form className='tg-box' onSubmit={e => { e.preventDefault(); if (valid) { options.localUsername = name; setEditing(false) } }}>
        <label className='tg-field'>Ton pseudo (3 à 16 lettres, chiffres ou _)
          <input className='tg-input' value={name} maxLength={16} onChange={e => setName(e.target.value)} />
        </label>
        <div className='tg-choices'>
          <button type='button' className='tg-btn tg-dark' onClick={() => setEditing(false)}>Annuler</button>
          <button type='submit' className='tg-btn tg-primary' disabled={!valid}>Valider</button>
        </div>
      </form>
    </div>}
  </Layer>
}
