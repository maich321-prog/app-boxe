import { render } from 'preact'
import './index.css'
import './ui/style.css'
import { createIdbStore } from './storage/store'
import { App } from './ui/App'

createIdbStore().then((store) => {
  render(<App store={store} />, document.getElementById('app')!)
})
