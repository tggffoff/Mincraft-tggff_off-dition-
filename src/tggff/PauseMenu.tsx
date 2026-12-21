import Layer from './Layer'

interface Props {
  onResume: () => void
  onSettings: () => void
  onQuit: () => void
  onReconnect?: () => void
  quitLabel: string
}

export default ({ onResume, onSettings, onQuit, onReconnect, quitLabel }: Props) => {
  return <Layer className='tg-overlay tg-center'>
    <h1 className='tg-title'>Pause</h1>
    <button type='button' className='tg-btn tg-primary' data-test-id='resume' onClick={onResume}>Reprendre</button>
    <button type='button' className='tg-btn' onClick={onSettings}>Paramètres</button>
    {onReconnect && <button type='button' className='tg-btn' onClick={onReconnect}>Se reconnecter</button>}
    <button type='button' className='tg-btn tg-dark' onClick={onQuit}>{quitLabel}</button>
  </Layer>
}
