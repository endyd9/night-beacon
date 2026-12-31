// Focused Web Audio lifecycle tests. The on-device decode and output checks use
// real WebViews and a browser analyser separately.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const crypto = require('node:crypto')
const expected = {
  battle: '0eb4f125c266dd998b4257b07de618311ddf97525cce98a020734bdfc3ffb7ba',
  boss: '134a032828debcf191d7a733bc88ce6f8e983639bc17cb04abeefe5ca00ee1d2',
}
for (const [name, sha] of Object.entries(expected)) {
  const wav = fs.readFileSync(path.join(__dirname,'web',name+'.wav'))
  assert.equal(crypto.createHash('sha256').update(wav).digest('hex'),sha)
}
const Score = vm.runInNewContext(fs.readFileSync(path.join(__dirname,'web/score.js'),'utf8')+'\nBeaconScore', {
  clearTimeout,setTimeout,performance,window:{},location:{protocol:'https:'},
  fetch:async(file)=>({ ok:true, arrayBuffer:async()=>file })
})
const nodes = new Set()
const api={
  currentTime:0,
  destination:{},
  createGain(){
    return {connect(){},gain:{
      value:0, cancelScheduledValues(){},
      setValueAtTime(x){this.value=x},
      linearRampToValueAtTime(x){this.value=x}
    }}
  },
  createBufferSource(){
    return {
      connect(){},
      start(t,offset){
        assert.equal(this.loop,true)
        assert(!nodes.has(this.buffer.name))
        nodes.add(this.buffer.name)
        this.at=offset
      },
      stop(){assert(nodes.delete(this.buffer.name))},disconnect(){}
    }
  },
  decodeAudioData(name){
    return { name,numberOfChannels:0,duration:name==='battle.wav'?32:25.6 }
  }
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
;(async()=>{
  const music=new Score(api,45,assert.fail)
  assert.equal(nodes.size,0)
  music.prepare()
  music.play(false)
  music.silence()
  await flush()
  assert.equal(nodes.size,0,'Late decode after pause')
  music.play(false)
  api.currentTime=36
  music.silence()
  music.play(false)
  assert.equal(music.active.source.at,4)
  for(let n=0;n<30;n++){music.play(false);music.play(true)}
  assert.equal(nodes.size,2)
  await new Promise(resolve=>setTimeout(resolve,880))
  assert.deepEqual([...nodes],['boss.wav'])
  music.setVolume(0);assert.equal(music.volume.gain.value,0)
  music.setVolume(65);assert.equal(music.volume.gain.value,.65)
  music.silence(true)
  assert.equal(nodes.size,0)
  assert(music.tracks.every(track=>track.offset===0))
  console.log('PASS originals, late decode, loop cursor, crossfades, duplicate guard, volume and teardown')
})().catch(e=>{console.error(e);process.exitCode=1})
