import * as T from 'three'

// Shared physical and artistic inputs. The environment updates these before animating the scene.
export const weather = {
  // Populated once by the grove and reused by the sound mixer and weather.
  entries: [] as {
    x: number
    z: number
    c: number
    s: number
    half: number
    depth: number
    top: number
  }[],
  trees: [] as { x: number; z: number; scale: number }[],
  hour: 15,
  day: 1,
  night: 0,
  wet: 0,
  rain: 0,
  snow: 0,
  autumn: 1,
  winter: 0,
  spring: 0,
  mist: 0,
  sun: new T.Vector3(-0.59, 0.58, 0.56).normalize(),
  sky: new T.Color(0.04, 0.21, 0.62),
  horizon: new T.Color(0.69, 0.81, 0.95),
}
