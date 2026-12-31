'use strict'

// WKWebView opens index.html via file://. Read only the two bundled WAVs through
// its native handler, so that local playback does not depend on file-origin fetch.
async function readScore(name) {
  const bridge = window.webkit?.messageHandlers?.beaconScore
  if (location.protocol === 'file:' && bridge) {
    const data = atob(await bridge.postMessage(name))
    const bytes = new Uint8Array(data.length)
    for (let i = 0; i < data.length; ++i) bytes[i] = data.charCodeAt(i)
    return bytes.buffer
  }
  const response = await fetch(name + '.wav')
  if (!response.ok) throw Error('Missing audio: ' + name)
  return response.arrayBuffer()
}

class BeaconScore {
  constructor(context, volume, onError) {
    this.context = context
    this.volume = context.createGain()
    this.volume.gain.value = volume / 100
    this.volume.connect(context.destination)
    this.tracks = ['battle', 'boss'].map((name) => ({
      name, buffer: null, source: null, offset: 0, level: context.createGain(),
      loading: false, release: null, retryAt: 0
    }))
    for (const track of this.tracks) track.level.connect(this.volume)
    this.wanted = null
    this.active = null
    this.onError = onError
  }

  async load(track) {
    if (track.buffer || track.loading || performance.now() < track.retryAt) return
    track.loading = true
    try {
      const pcm = await this.context.decodeAudioData(await readScore(track.name))
      // Keep the original bar length, but taper the endpoints of the decoded copy.
      const edge = Math.min(Math.floor(pcm.sampleRate * .006), pcm.length >> 1)
      for (let ch = 0; ch < pcm.numberOfChannels; ch++) {
        const samples = pcm.getChannelData(ch)
        for (let i = 0; i < edge; ++i) {
          const gain = .5 - .5 * Math.cos(Math.PI*i/edge)
          samples[i] *= gain
          samples[pcm.length-1-i] *= gain
        }
      }
      track.buffer = pcm
      this.mix()
    } catch (error) {
      track.retryAt = performance.now() + 4000
      if (track === this.wanted) this.onError(track.name)
    } finally {
      track.loading = false
    }
  }

  prepare() {
    for (const track of this.tracks) this.load(track)
  }

  setVolume(value) {
    const gain = this.volume.gain
    gain.cancelScheduledValues(this.context.currentTime)
    gain.setValueAtTime(value / 100, this.context.currentTime)
  }

  play(boss) {
    this.wanted = this.tracks[boss ? 1 : 0]
    this.load(this.wanted)
    this.mix()
  }

  mix() {
    const next = this.wanted
    if (!next?.buffer || next === this.active) return
    const now = this.context.currentTime
    const duration = this.active ? .72 : .12
    this.active = next
    for (const track of this.tracks) {
      if (track === next && !track.source) {
        const node = this.context.createBufferSource()
        node.buffer = track.buffer
        node.loop = true
        node.connect(track.level)
        node.start(now, track.offset)
        track.source = node
        track.started = now
      }
      if (!track.source) continue
      clearTimeout(track.release)
      const gain = track.level.gain
      const held = gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(held, now)
      const target = track === next ? (next.name === 'battle' ? .74 : .93) : 0
      gain.linearRampToValueAtTime(target, now + duration)
      if (track !== next) {
        track.release = setTimeout(() => {
          if (track !== this.active) this.stop(track)
        }, duration*1000 + 50)
      }
    }
  }

  stop(track) {
    clearTimeout(track.release)
    const now = this.context.currentTime
    if (track.source) {
      track.offset = (track.offset + now - track.started) % track.buffer.duration
      track.source.stop()
      track.source.disconnect()
      track.source = null
    }
    track.level.gain.cancelScheduledValues(now)
    track.level.gain.setValueAtTime(0,now)
  }

  silence(reset = false) {
    this.active = this.wanted = null
    for (const track of this.tracks) {
      this.stop(track)
      if (reset) track.offset = 0
    }
  }
}
