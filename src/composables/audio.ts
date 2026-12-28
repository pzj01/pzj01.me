import type { App } from 'vue'

type UseMediaControlsOptions = Parameters<typeof useMediaControls>[1]

const audioKey = Symbol('audio')
const audioContextKey = Symbol('audioContext')

export function provideAudio(app: App) {
  const audio = new Audio()
  app.provide(audioKey, audio)
}

export function provideAudioContext(app: App) {
  const audioContext = new AudioContext()
  app.provide(audioContextKey, audioContext)
}

export function useAudio(options?: UseMediaControlsOptions) {
  const audio = inject<HTMLAudioElement | undefined>(audioKey, undefined)

  if (!audio) {
    return {
      audio: undefined as unknown as HTMLAudioElement,
      playing: ref(false),
      buffered: ref<[number, number][]>([]),
    }
  }

  const controls = useMediaControls(audio, options)

  return {
    audio,
    ...controls,
  }
}

export function useAudioContext() {
  const context = inject<AudioContext>(audioContextKey)

  if (!context) {
    throw new Error('audioContext is not provided')
  }

  return context
}
