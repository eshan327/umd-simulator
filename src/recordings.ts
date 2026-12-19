import { asset } from './assets'

// Download once as the campus opens. The offline build supplies the same
// encoded files as data URLs. A failed decode affects only its own layer.
export function fieldRecordings() {
  const decoder = new OfflineAudioContext(1, 1, 32000)
  async function load(name: string) {
    try {
      const response = await fetch(asset('audio/' + name))
      if (!response.ok) throw Error('Audio ' + response.status)
      return await decoder.decodeAudioData(await response.arrayBuffer())
    } catch {
      console.warn('Using local sound synthesis for ' + name)
      return undefined
    }
  }
  return Promise.all([load('falls.mp3'), load('steps.wav'), load('hall.mp3')]).then(
    ([water, shoes, crowd]) => {
      const steps: AudioBuffer[] = []
      if (shoes && shoes.duration >= 5.99) {
        const stride = shoes.sampleRate / 2
        for (let i = 0; i < 12; i++) {
          const step = decoder.createBuffer(1, stride, shoes.sampleRate)
          step.copyToChannel(shoes.getChannelData(0).subarray(i * stride, (i + 1) * stride), 0)
          steps.push(step)
        }
      }
    return { water, steps, crowd, decoder }
    },
  )
}
export type Recordings = Awaited<ReturnType<typeof fieldRecordings>>
