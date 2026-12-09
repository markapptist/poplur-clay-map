// @vitest-environment happy-dom
// App Review 2.1(a), 9 Dec 2026: "when we tapped on 'Get Credits', no action
// took place". AVATAR's GET CREDITS posted a 'purchaseCredits' bridge message
// that no native shell handles. Inside the app it must open the Store page,
// whose checkout is the one StoreKit answers, and send nothing dead to native.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

const posted: unknown[] = []
vi.mock('../nativeBridge', async importOriginal => ({
  ...await importOriginal<typeof import('../nativeBridge')>(),
  isNativeShell: () => true,
  postNativeEvent: (message: unknown) => { posted.push(message); return true },
}))
vi.mock('../pop', () => ({ playPop: () => {} }))
vi.mock('../cubeNavigationSound', () => ({ playCubeNavigationPop: () => {}, markCubeNavigationPop: () => {} }))
vi.mock('../poplurCredits', () => ({
  AVATAR_CUBE_COST: 25,
  canAfford: () => false,
  creditBalance: () => 0,
  onCreditsChange: () => () => {},
  refreshCredits: async () => 0,
}))
vi.mock('../avatarCube', () => ({
  avatarCubes: () => [],
  deleteAvatarCube: async () => {},
  onAvatarCubeChange: () => () => {},
  readCubeBlob: async () => null,
  saveAvatarCube: async () => null,
  wearAvatarCube: async () => {},
  wornCubeId: () => null,
}))
vi.mock('../meshy', () => ({
  MeshyUnavailable: class extends Error {},
  bakeLogoCube: async () => null,
  generateMeshyCube: async () => null,
  isMeshyConfigured: () => true,
}))
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

describe('AVATAR GET CREDITS', () => {
  it('opens the Store inside the app instead of posting a message nobody handles', async () => {
    const { default: AvatarScreen } = await import('../AvatarScreen')
    const opened = vi.fn()
    window.addEventListener('poplur-open-store', opened)
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(<AvatarScreen onClose={() => {}} />))
      const getCredits = [...container.querySelectorAll('button')]
        .find(button => button.textContent?.trim() === 'GET CREDITS')!
      expect(getCredits).toBeTruthy()
      await act(async () => getCredits.click())
      expect(opened).toHaveBeenCalledTimes(1)
      expect(posted).not.toContainEqual(expect.objectContaining({ type: 'purchaseCredits' }))
    } finally {
      window.removeEventListener('poplur-open-store', opened)
      await act(async () => root.unmount())
      container.remove()
    }
  })
})
