import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import type { Store } from '../storage/store'

export const LOAD_ERROR = "Impossible de lire tes données. Ferme l'app et rouvre-la."
export const SAVE_ERROR = "Impossible d'enregistrer. Tes données actuelles sont intactes. Réessaie."

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const s = useContext(StoreContext)
  if (!s) throw new Error('StoreContext manquant')
  return s
}
