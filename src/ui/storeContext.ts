import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import type { Store } from '../storage/store'

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const s = useContext(StoreContext)
  if (!s) throw new Error('StoreContext manquant')
  return s
}
