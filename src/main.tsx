import { render } from 'preact'
import './index.css'
import './ui/style.css'
import { createIdbStore } from './storage/store'
import { App } from './ui/App'

const root = document.getElementById('app')!

createIdbStore()
  .then((store) => {
    render(<App store={store} />, root)
  })
  .catch(() => {
    render(
      <p class="banner error" role="alert">
        Impossible d'ouvrir la base de données de l'app. Ferme l'app et rouvre-la.
      </p>,
      root,
    )
  })
