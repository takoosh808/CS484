/* Voice input safety rules and the real sensor report. The browser parts are checked separately. */
import { describe, expect, it } from 'vitest'
import { scenarios } from '../src/data/scenarios/index.ts'
import { createSession, defaultData, getStep, transition } from '../src/engine/engine.ts'
import type { Scenario, SessionState, UserData } from '../src/engine/types.ts'
import { linksFrom } from '../src/engine/validate.ts'
import { checkMotion, describeSensors, hasMotionData, mediaErrorState, motionNote, unchecked } from '../src/sensors.ts'
import { voiceErrorMessage } from '../src/voice.ts'

const byId = (id: string) => scenarios.find((s) => s.id === id)!
const lost = byId('lost-visitor')

const voice = (s: Scenario, state: SessionState, text: string, data?: UserData) =>
  transition(s, state, { type: 'command', text, source: 'voice' }, data)
const typed = (s: Scenario, state: SessionState, text: string, data?: UserData) =>
  transition(s, state, { type: 'command', text }, data)

const atConfirm = () => voice(lost, voice(lost, createSession(lost), 'Help.'), 'Jordan')

describe('voice commands', () => {
  it('understands what a recognizer typically returns, including capitals and punctuation', () => {
    expect(atConfirm().stepId).toBe('helpConfirmJordan')
  })

  it('never moves on words it does not recognize', () => {
    const state = voice(lost, atConfirm(), 'confirmation pending')
    expect(state.stepId).toBe('helpConfirmJordan')
    expect(state.utterance.text).toContain("I didn't understand")
  })

  it.each(['confirm', 'yes', 'confirm and share my location'])('needs "%s" twice before sending', (word) => {
    const once = voice(lost, atConfirm(), word)
    expect(once.stepId).toBe('helpConfirmJordan')
    expect(once.utterance.text).toMatch(/I heard ".+"\. To be sure, say it again, or press the button\./)
    expect(voice(lost, once, word).stepId).toMatch(/^helpCallingJordan/)
  })

  it('starts over if anything else is heard between the two', () => {
    for (const between of ['repeat', 'what', 'safety notice', 'sensor status']) {
      const state = voice(lost, voice(lost, voice(lost, atConfirm(), 'confirm'), between), 'confirm')
      expect(state.stepId, between).toBe('helpConfirmJordan')
    }
  })

  it('does not count a first "confirm" toward sharing the location', () => {
    const state = voice(lost, voice(lost, atConfirm(), 'confirm'), 'confirm and share my location')
    expect(state.stepId).toBe('helpConfirmJordan')
  })

  it('forgets what it heard after leaving the screen', () => {
    const heard = voice(lost, atConfirm(), 'confirm')
    const back = voice(lost, voice(lost, heard, 'change contact'), 'Jordan')
    expect(voice(lost, back, 'confirm').stepId).toBe('helpConfirmJordan')
  })

  it('lets a typed command or button act at once', () => {
    expect(typed(lost, atConfirm(), 'confirm').stepId).toBe('helpCallingJordan')
    expect(transition(lost, atConfirm(), { type: 'choose', index: 0 }).stepId).toBe('helpCallingJordan')
  })

  it('lets voice cancel at once', () => {
    expect(voice(lost, atConfirm(), 'cancel').stepId).toBe('helpCancelled')
  })

  it('guards every choice that sends a request or deletes history, in every scenario', () => {
    const risky = (id: string, to: string) =>
      to === 'deleting' || (/^helpConfirm/.test(id) && /^helpCalling/.test(to))
    let checked = 0
    for (const s of scenarios) {
      for (const id of Object.keys(s.steps)) {
        for (const choice of getStep(s, id).choices) {
          if (!risky(id, choice.to)) continue
          checked++
          expect(choice.guarded, `${s.id} ${id} ${choice.label}`).toBe(true)
        }
      }
    }
    expect(checked).toBeGreaterThan(10)
  })

  it('has no other way into a sending step from a user choice', () => {
    for (const s of scenarios) {
      for (const id of Object.keys(s.steps).filter((key) => !/^helpConfirm/.test(key))) {
        const sending = getStep(s, id).choices.filter((c) => /^helpCalling/.test(c.to))
        expect(sending, `${s.id} ${id}`).toEqual([])
      }
    }
    expect(linksFrom(getStep(lost, 'help')).some((to) => to.startsWith('helpCalling'))).toBe(false)
  })
})

describe('real sensor status', () => {
  it.each([
    ['NotAllowedError', 'permission denied'],
    ['SecurityError', 'permission denied'],
    ['NotFoundError', 'not detected'],
    ['NotReadableError', 'temporarily unavailable'],
    ['AbortError', 'temporarily unavailable'],
  ])('reports %s as "%s"', (name, state) => {
    expect(mediaErrorState(name)).toBe(state)
  })

  it('does not treat empty motion events as a sensor', () => {
    expect(hasMotionData({ accelerationIncludingGravity: { x: null }, rotationRate: { alpha: null } })).toBe(false)
    expect(hasMotionData({})).toBe(false)
    expect(hasMotionData({ accelerationIncludingGravity: { x: 0 } })).toBe(true)
  })

  const fakeWindow = (reading?: object) => {
    const target = new EventTarget() as EventTarget & Record<string, unknown>
    target.DeviceMotionEvent = Event
    if (reading) setTimeout(() => target.dispatchEvent(Object.assign(new Event('devicemotion'), reading)), 5)
    return target as unknown as Window
  }

  it('finds a motion sensor only when a reading arrives', async () => {
    expect(await checkMotion(fakeWindow({ accelerationIncludingGravity: { x: 9.8 } }), 100)).toBe('available')
    expect(await checkMotion(fakeWindow(), 20)).toBe('not detected')
    expect(await checkMotion(new EventTarget() as unknown as Window, 20)).toBe('not supported')
  })

  it('explains a missing motion reading without claiming to know the cause', () => {
    expect(motionNote('not detected')).toMatch(/gave no motion readings.*cannot tell which.*unavailable/)
    expect(motionNote('checking')).toContain('up to 2 seconds')
    expect(motionNote('available')).toBe('')
    expect(motionNote('not checked')).toBe('')
  })

  it('says only what was checked, and that events remain simulated', () => {
    const words = describeSensors({ ...unchecked, camera: 'permission denied', motion: 'not detected' })
    expect(words).toContain('camera permission denied, microphone not checked, motion sensor no motion data')
    expect(words).toContain('still simulated')
  })

  it('can be heard from any scenario without moving', () => {
    for (const s of scenarios) {
      const start = createSession(s)
      const data: UserData = { ...defaultData(), sensorReport: 'REPORT' }
      expect(typed(s, start, 'sensor status', data)).toMatchObject({ stepId: start.stepId, utterance: { text: 'REPORT' } })
      expect(typed(s, start, 'sensor status').utterance.text).toContain('have been checked')
    }
  })
})

describe('voice input errors', () => {
  it.each(['not-allowed', 'audio-capture', 'network', 'no-speech', 'something-new'])(
    'explains "%s" and offers typing',
    (error) => {
      expect(voiceErrorMessage(error)).toContain('You can type instead.')
    },
  )
})
