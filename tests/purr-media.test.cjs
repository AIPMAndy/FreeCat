const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const test = require('node:test')
const assert = require('node:assert/strict')
const code = fs.readFileSync(path.join(__dirname, '..', 'purr-media.js'), 'utf8')

function device(userAgent = 'iPhone', platform = 'iPhone', maxTouchPoints = 5) {
  const pending = [], states = [], events = {}
  let timeout
  const player = {
    paused: true,
    setAttribute() {},
    hasAttribute(name) { return !!this[name] },
    addEventListener(name, fn) { events[name] = fn },
    pause() { this.paused = true },
    play() {
      this.paused = false
      return new Promise((resolve, reject) => pending.push({resolve, reject}))
    }
  }
  const listen = (name, handler) => { events[name] = handler }
  const window = {navigator: {userAgent, platform, maxTouchPoints}, addEventListener:listen}
  const document = {createElement: () => player, hidden:false, addEventListener:listen}
  vm.runInNewContext(code,{window,document,
    setTimeout(fn, ms) { assert.equal(ms,3000);timeout=fn },
    clearTimeout() { timeout=undefined }
  })
  const track=window.createPurrTrack('cat.mp3', (...args)=>states.push(args), ()=>true)
  return {track, states, player, pending, events, document, timeout:()=>timeout}
}

test('no Android/desktop override, iPad desktop mode and iOS app use the native path',()=>{
  assert.equal(device('Android','Linux').track,null)
  assert.equal(device('Macintosh','MacIntel',0).track,null)
  assert.ok(device('Macintosh','MacIntel',5).track)
  assert.ok(device('iPhone wxwork MicroMessenger').track)
})
test('no autoplay and a slow cold start receives the full preview',async()=>{
  const d=device()
  assert.equal(d.pending.length,0)
  d.track.preview()
  assert.equal(d.pending.length,1)
  assert.equal(d.track.enabled,false)
  assert.equal(d.timeout(),undefined)
  d.pending[0].resolve()
  await Promise.resolve()
  assert.equal(d.track.playing,true)
  d.timeout()()
  assert.equal(d.track.playing,false)
  assert.equal(d.track.enabled,true)
})
test('keep playing during a stroke and pause on release, then respect explicit mute',async()=>{
  const d=device()
  d.track.preview()
  d.pending[0].resolve()
  await Promise.resolve()
  d.track.touch(true)
  d.timeout()()
  assert.equal(d.track.playing,true)
  d.track.touch(false)
  assert.equal(d.player.paused,true)
  d.track.touch(true)
  d.pending[1].resolve()
  await Promise.resolve()
  assert.equal(d.track.playing,true)
  d.track.disable()
  d.track.touch(true)
  assert.equal(d.pending.length,2)
  assert.equal(d.player.paused,true)
})
test('a rejected request leaves no false on state and allows another gesture',async()=>{
  const d=device()
  d.track.preview()
  d.pending[0].reject(Error('blocked'))
  await Promise.resolve()
  assert.deepEqual(d.states,[[false,true]])
  d.track.preview()
  d.pending[1].resolve()
  await Promise.resolve()
  assert.equal(d.track.enabled,true)
})
test('hiding, freezing, navigating away or muting invalidates a pending preview',async()=>{
  for(const event of ['visibilitychange','freeze','pagehide','blur','mute']){
    const d=device()
    d.track.preview()
    d.document.hidden=event==='visibilitychange'
    if(event==='mute')d.track.disable()
    else d.events[event]()
    d.pending[0].resolve()
    await Promise.resolve()
    assert.equal(d.track.enabled,false,event)
    assert.equal(d.player.paused,true,event)
    assert.equal(d.timeout(),undefined,event)
  }
})
test('a media decoding error switches the button off',async()=>{
  const d=device()
  d.track.preview()
  d.pending[0].resolve()
  await Promise.resolve()
  d.player.error={code:3}
  d.events.error()
  assert.equal(d.track.enabled,false)
  assert.equal(d.player.paused,true)
  assert.deepEqual(d.states.at(-1),[false,true])
})
