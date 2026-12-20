// One neighbouring district is sufficient for this measured collar. Fetch
// first, build once on demand. A superseded request never touches the scene.
export function neighbor<T>(load: () => Promise<T>, mount: (module: T) => () => void, failed: () => void) {
  let serial = 0,
    release: (() => void) | undefined,
    request: Promise<boolean> | undefined
  let retryAt = -Infinity,
    lastNear = -Infinity
  function ensure() {
    if (release) return Promise.resolve(true)
    if (request) return request
    const id = ++serial
    request = load()
      .then((module) => {
        if (id !== serial) return false
        release = mount(module)
        return true
      })
      .catch(() => {
        if (id === serial) {
          retryAt = lastNear + 5
          failed()
        }
        return false
      })
      .finally(() => {
        if (id === serial) request = undefined
      })
    return request
  }
  function clear() {
    ++serial
    request = undefined
    release?.()
    release = undefined
    lastNear = retryAt = -Infinity
  }
  function update(now: number, x: number, z: number, vx: number, vz: number, pinned: boolean) {
    if (pinned || nearNorth(x, z) || nearNorth(x + vx * 4, z + vz * 4)) {
      lastNear = now
      if (!release && !request && now >= retryAt) void ensure()
    } else if ((release || request) && now - lastNear > 30 && (z > 18 || x > 220)) clear()
  }
  return {
    update,
    ensure,
    clear,
    get ready() {
      return !!release
    },
  }
}
export function nearNorth(x: number, z: number) {
  return z < -106 && x < 145
}
