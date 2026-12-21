import { proxy, useSnapshot } from 'valtio'
import { activeModalStack, miscUiState } from '../globalState'
import { hadModsActivated } from '../clientMods'
import HomeMenu from '../tggff/HomeMenu'
import { withInjectableUi } from './extendableSystem'

export const mainMenuState = proxy({
  serviceWorkerLoaded: false,
})

const MainMenuRenderAppBase = () => {
  const haveModals = useSnapshot(activeModalStack).length
  const { gameLoaded, fsReady } = useSnapshot(miscUiState)
  const { state: hadModsActivatedState } = useSnapshot(hadModsActivated)

  if (haveModals || gameLoaded || !fsReady || !hadModsActivatedState) return null
  return <HomeMenu />
}

export default withInjectableUi(MainMenuRenderAppBase, 'mainMenuProvider')
