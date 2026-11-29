import { render } from 'preact'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './index.css'
import './ui/style.css'
import { createIdbStore } from './storage/store'
import { App } from './ui/App'
import { applyTheme, getThemePref } from './ui/theme'

const root = document.getElementById('app')!
applyTheme(getThemePref())

// Demande au navigateur de ne pas effacer les données de l'app (iOS les vide sinon après un temps sans usage).
navigator.storage?.persist?.().catch(() => {})

// Si la base tarde (une ancienne fenêtre de l'app la garde ouverte), on le dit au lieu d'un écran vide.
const slow = setTimeout(() => {
  render(
    <p class="banner" role="status">
      Mise à jour de l'app en cours. Si rien ne s'affiche, ferme toutes les fenêtres de l'app et rouvre-la.
    </p>,
    root,
  )
}, 3000)

createIdbStore()
  .then((store) => {
    clearTimeout(slow)
    render(<App store={store} />, root)
  })
  .catch(() => {
    clearTimeout(slow)
    render(
      <p class="banner error" role="alert">
        Impossible d'ouvrir la base de données de l'app. Ferme l'app et rouvre-la.
      </p>,
      root,
    )
  })
