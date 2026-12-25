const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const crypto = require('node:crypto').webcrypto

for (const edition of ['web', 'ui']) {
  let now = 1_200_000
  const scheduled = []
  class TestDate extends Date { static now() { return now } }
  const node = { addEventListener() {} }
  const context = {
    crypto, Date: TestDate, assert, scheduled, advance: ms => { now += ms },
    document: { addEventListener() {}, querySelector() { return node } },
    localStorage: {getItem(){return null}}
  }
  vm.runInNewContext(fs.readFileSync(edition + '/app.js','utf8') + `
    save = render = rate = enableAudio = () => {}
    const param = {setValueAtTime(){}, exponentialRampToValueAtTime(){}}
    audio = {
      state:'running', currentTime:100,
      createOscillator() {
        return {
          frequency:param, connect(){return {connect(){}}},
          start(t){scheduled.push(t)}, stop(){}
        }
      },
      createGain(){return {gain:param}}
    }
    sub().length = 25
    startPause()
    scheduleTicks(state.active)
    scheduleTicks(state.active)
    assert.deepEqual([...scheduled],[120,121,122,123,124])
    advance(3000)
    startPause()
    scheduleTicks(state.active)
    assert.equal(ticks.length,0)
    advance(10000)
    startPause()
    state.sound = false
    scheduleTicks(state.active)
    assert.equal(ticks.length,0)
    advance(28000)
    finish(true)
    assert.equal(sub().logs[0].seconds,25)
    assert.equal(sub().logs[0].end - sub().logs[0].start,35000)
    sub().mode='up'
    startPause()
    advance(90000)
    startPause()
    advance(30000)
    finish()
    assert.equal(sub().logs[0].seconds,90)
    assert.equal(sub().logs[0].end - sub().logs[0].start,90000)
    assert.equal(clock(3655),'01:00:55')
  `, context)
  console.log(edition, 'timer, pause, tick scheduling, mute and stopwatch passed')
}
