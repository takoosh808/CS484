/*
  Setup for a new user: the safety notice, permissions, building map, guidance mode and
  support contacts (Phase II WRS section 4.1.3, NFR-12 and OP-21).
*/
import type { Choice, DraftUpdate, Scenario, Step, StepContext } from '../../engine/types.ts'
import { DISCLAIMER } from '../safety.ts'
import type { Preferences } from '../user.ts'

const cancel: Choice = { label: 'Cancel', to: 'cancelled', say: ['stop'], update: () => null, exit: true }

const change =
  (patch: (draft: Preferences) => Partial<Preferences>): DraftUpdate =>
  ({ draft }) => ({ ...draft, ...patch(draft) })

const step = (title: string, speech: string, choices: Choice[], extra: Partial<Step> = {}): Step => ({
  status: 'confirm',
  title,
  speech,
  choices: [...choices, cancel],
  assumptions: ['DEC-28', 'SIM-4'],
  requirements: ['NFR-5'],
  ...extra,
})

export const modeNames: Record<Preferences['guidanceMode'], string> = {
  both: 'audio and vibration',
  audio: 'audio only',
  vibration: 'vibration for turns',
}

const modeChoice = (saved: Preferences, mode: Preferences['guidanceMode'], label: string, say: string[]): Choice => ({
  label,
  to: 'jordan',
  say,
  primary: saved.guidanceMode === mode,
  // Turn cues by vibration need vibration to be on.
  update: change((p) => ({
    guidanceMode: mode,
    vibration: mode === 'vibration' && p.vibration === 'off' ? 'high' : p.vibration,
  })),
})

const contactStep = (
  title: string,
  who: string,
  field: 'contactJordan' | 'contactDesk',
  to: string,
): Step =>
  step(
    title,
    `Do you want to allow ${who} as a support contact? This is optional. Nothing is sent now.`,
    [
      { label: 'Yes, allow', to, say: ['yes', 'allow'], update: change(() => ({ [field]: true })), primary: false },
      { label: 'No', to, say: ['do not allow'], update: change(() => ({ [field]: false })), primary: false },
    ],
    { assumptions: ['DEC-27', 'SIM-6'], requirements: ['FR-7', 'NFR-9'] },
  )

const contactSummary = (p: Preferences) => {
  const allowed = [p.contactJordan && 'Jordan', p.contactDesk && 'campus access desk'].filter(Boolean)
  return allowed.length ? allowed.join(' and ') : 'none'
}

export const gettingStarted: Scenario = {
  id: 'getting-started',
  title: 'Getting started',
  demo: {
    requirements: 'NFR-12, NFR-5, NFR-9, FR-7',
    howToRun:
      'Go through setup. Turn a contact off, save, then ask for help in another scenario: that contact is no longer offered. Select Reset demo to restore both.',
  },
  start: 'welcome',
  steps: {
    welcome: step(
      'Getting started',
      `${DISCLAIMER} Say I understand to continue.`,
      [{ label: 'I understand', to: 'permissions', say: ['continue'] }],
      { detail: 'First, the safety notice.', assumptions: ['DEC-30', 'DEC-28'], requirements: ['NFR-12'] },
    ),
    permissions: step(
      'Permissions',
      'Guidance in this prototype needs no permissions. The microphone is used only if you allow voice input. The camera is used only if you start its preview.',
      [{ label: 'Continue', to: 'map' }],
      { assumptions: ['DEC-24', 'DEC-23'], requirements: ['NFR-8', 'NFR-9'] },
    ),
    map: step(
      'Building map',
      'Choose a building map. One map is available: the demo building.',
      [{ label: 'Demo building', to: 'mode' }],
      { assumptions: ['ASM-1', 'ASM-2', 'DEC-28'], requirements: ['FR-11'] },
    ),
    mode: ({ saved }: StepContext): Step =>
      step(
        'How should I guide you?',
        'Choose audio and vibration, audio only, or vibration for turns. With vibration for turns, I still say everything else.',
        [
          modeChoice(saved, 'both', 'Both', ['audio and vibration', 'audio plus vibration']),
          modeChoice(saved, 'audio', 'Audio only', ['audio']),
          modeChoice(saved, 'vibration', 'Vibration turns', ['vibration for turns', 'vibration']),
        ],
        { assumptions: ['DEC-28', 'SIM-2'], requirements: ['NFR-3', 'NFR-5'] },
      ),
    jordan: contactStep('Allow Jordan?', 'Jordan, your caretaker,', 'contactJordan', 'desk'),
    desk: contactStep('Allow the access desk?', 'the campus access desk', 'contactDesk', 'review'),
    review: ({ draft }: StepContext): Step =>
      step(
        'Save this setup?',
        `You chose ${modeNames[draft.guidanceMode]}. Allowed support contacts: ${contactSummary(draft)}. Nothing is saved yet.`,
        [
          { label: 'Save setup', to: 'saving', say: ['save'] },
          { label: 'Change setup', to: 'mode', say: ['change'] },
        ],
        { detail: 'Not saved yet.' },
      ),
    saving: {
      status: 'confirm',
      title: 'Saving…',
      speech: 'Saving your setup.',
      choices: [],
      request: { kind: 'savePreferences', ok: 'done', failed: 'failed' },
      assumptions: ['SIM-4'],
      requirements: ['NFR-5'],
    },
    done: ({ saved }: StepContext): Step => ({
      status: 'arrived',
      title: 'Setup saved',
      detail: `Contacts: ${contactSummary(saved)}.`,
      speech: `Your setup is saved: ${modeNames[saved.guidanceMode]}. Allowed support contacts: ${contactSummary(saved)}.`,
      choices: [{ label: 'Done', to: 'welcome' }],
      assumptions: ['DEC-27', 'DEC-28'],
      requirements: ['NFR-5'],
    }),
    failed: step('Not saved', 'I could not confirm that your setup was saved. Your previous setup remains.', [
      { label: 'Try again', to: 'saving' },
    ]),
    cancelled: {
      status: 'ready',
      title: 'Setup cancelled',
      detail: 'Your previous setup remains.',
      speech: 'Setup cancelled. Your previous setup remains.',
      choices: [{ label: 'Start again', to: 'welcome' }],
      assumptions: ['DEC-28'],
      requirements: ['NFR-5'],
    },
  },
}
