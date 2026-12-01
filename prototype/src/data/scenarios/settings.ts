import type { Choice, DraftUpdate, Scenario, Step, StepContext } from '../../engine/types.ts'
import type { Preferences } from '../user.ts'

export const VOLUME_LEVELS = [0.2, 0.4, 0.6, 0.8, 1]
export const SPEEDS = [0.75, 1, 1.25, 1.5]
export const TEXT_SCALES = [1, 1.25, 1.5]
const VIBRATIONS: Preferences['vibration'][] = ['off', 'low', 'high']

/** The next value up or down a scale, stopping at either end. */
export function nudge<T extends number | string>(scale: T[], value: T, by: 1 | -1): T {
  if (typeof value === 'number') {
    const numbers = scale as number[]
    const next = by > 0 ? numbers.find((n) => n > value) : numbers.findLast((n) => n < value)
    return (next ?? value) as T
  }
  return scale[Math.min(scale.length - 1, Math.max(0, scale.indexOf(value) + by))]
}

const volumeName = (p: Preferences) => `volume level ${Math.round(p.volume * 5)} of 5`
const repeatName = (p: Preferences) => `${p.repetition} repeats`
const speedName = (p: Preferences) => `speed ${p.speechRate}x`
const vibrationName = (p: Preferences) => (p.vibration === 'off' ? 'vibration off' : `${p.vibration} vibration`)
const textName = (p: Preferences) => `text ${p.textScale * 100}%`

const routeName = (p: Preferences) => `route ${p.floorRoute}`
const ROUTES: Preferences['floorRoute'][] = ['ask', 'elevator', 'stairs']

const describers = [volumeName, repeatName, speedName, vibrationName, textName, routeName]

/** The settings that differ from the saved ones, in words. */
export function changes({ saved, draft }: StepContext): string[] {
  return describers.map((name) => [name(saved), name(draft)]).flatMap(([was, now]) => (was === now ? [] : [now]))
}

const proposal = (context: StepContext) => {
  const list = changes(context)
  return list.length ? `Proposed, not saved: ${list.join(', ')}.` : 'Nothing has changed yet.'
}

const change =
  (patch: (draft: Preferences) => Partial<Preferences>): DraftUpdate =>
  ({ draft }) => ({ ...draft, ...patch(draft) })

const louder = change((p) => ({ volume: nudge(VOLUME_LEVELS, p.volume, 1) }))
const fewer = change(() => ({ repetition: 'fewer' }))

const cancel: Choice = { label: 'Cancel', to: 'cancelled', say: ['stop'], update: () => null, exit: true }
const preview: Choice = { label: 'Preview', to: 'preview', say: ['preview changes'], primary: true }

const common = { assumptions: ['DEC-13', 'SIM-4'], requirements: ['NFR-5'] }

/** Page 1 holds the two settings in the slide scenario. */
function adjust(context: StepContext): Step {
  const { draft } = context
  const stay = (label: string, update: DraftUpdate, say?: string[]): Choice => ({ label, to: 'adjust', update, say })
  return {
    status: 'confirm',
    title: 'Adjust guidance',
    speech: changes(context).length
      ? `${proposal(context)} Say another change, preview changes, or cancel.`
      : `Now ${volumeName(draft)}, ${repeatName(draft)}. Choose a change.`,
    choices: [
      stay('Louder', louder),
      stay('Quieter', change((p) => ({ volume: nudge(VOLUME_LEVELS, p.volume, -1) }))),
      draft.repetition === 'fewer'
        ? stay('More repeats', change(() => ({ repetition: 'standard' })), ['standard repeats'])
        : stay('Fewer repeats', fewer),
      { label: 'More settings', to: 'more' },
      preview,
      cancel,
    ],
    events: [
      {
        label: 'Caretaker picks louder and fewer repeats',
        to: 'preview',
        update: (c) => ({ ...c.draft, ...louder(c), repetition: 'fewer' }),
      },
    ],
    assumptions: [...common.assumptions, 'DEC-14', 'ASM-15'],
    requirements: common.requirements,
  }
}

/** Page 2 holds the settings added from the Phase I manual and the WRS. */
function more(context: StepContext): Step {
  const { draft } = context
  const stay = (label: string, update: DraftUpdate, say?: string[]): Choice => ({ label, to: 'more', update, say })
  const nextVibration = VIBRATIONS[(VIBRATIONS.indexOf(draft.vibration) + 1) % VIBRATIONS.length]
  const nextRoute = ROUTES[(ROUTES.indexOf(draft.floorRoute) + 1) % ROUTES.length]
  return {
    status: 'confirm',
    title: 'More settings',
    speech: changes(context).length
      ? proposal(context)
      : `Speed ${draft.speechRate}x, ${vibrationName(draft)}, ${textName(draft)}, ${routeName(draft)}.`,
    choices: [
      stay('Faster', change((p) => ({ speechRate: nudge(SPEEDS, p.speechRate, 1) }))),
      stay('Slower', change((p) => ({ speechRate: nudge(SPEEDS, p.speechRate, -1) }))),
      stay('Larger text', change((p) => ({ textScale: nudge(TEXT_SCALES, p.textScale, 1) }))),
      stay('Smaller text', change((p) => ({ textScale: nudge(TEXT_SCALES, p.textScale, -1) }))),
      stay('Vibration', change(() => ({ vibration: nextVibration })), ['change vibration']),
      stay('Floor route', change(() => ({ floorRoute: nextRoute })), ['change floor route']),
      { label: 'Back', to: 'adjust' },
      preview,
      cancel,
    ],
    assumptions: [...common.assumptions, 'DEC-15', 'SIM-9'],
    requirements: ['FR-6', 'NFR-2', 'NFR-5'],
  }
}

/** Plays the sample with the proposed settings. Nothing is saved yet. */
function previewStep(context: StepContext): Step {
  const sample = 'Sample only, not a real direction: turn left now.'
  const heard = context.draft.repetition === 'standard' ? `${sample} ${sample}` : sample
  return {
    status: 'confirm',
    title: 'Preview. Not saved.',
    detail: changes(context).join(', ') || 'No changes.',
    speech: `${proposal(context)} ${heard} Say save, change settings, or cancel.`,
    haptic: 'left',
    previewDraft: true,
    choices: [
      { label: 'Save changes', to: 'saving', say: ['save'] },
      { label: 'Change settings', to: 'adjust', say: ['change'] },
      cancel,
    ],
    assumptions: ['DEC-13', 'DEC-14', 'DEC-21', 'ASM-15'],
    requirements: ['NFR-5'],
  }
}

export const settings: Scenario = {
  id: 'settings',
  title: '4. Guidance settings',
  asIs: {
    user: 'A visually impaired user and their caretaker',
    goal: 'Make spoken guidance easier to hear and follow',
    story: [
      'The user finds the directions too quiet and hears repeated instructions more often than needed.',
      'They ask their caretaker to help adjust the settings.',
      'The user has trouble checking visual controls and cannot easily tell whether the changes are right.',
      'The caretaker can help, but the user cannot easily check or approve the result.',
    ],
  },
  start: 'home',
  steps: {
    home: {
      status: 'ready',
      title: 'THEIA',
      detail: 'Say settings to adjust spoken guidance.',
      speech: 'THEIA is ready. Say settings to hear your current settings.',
      choices: [{ label: 'Settings', to: 'current' }],
      assumptions: ['SIM-3', 'SIM-4'],
      requirements: ['NFR-5'],
    },
    current: ({ saved }) => ({
      status: 'confirm',
      title: 'Your settings',
      detail: `${volumeName(saved)}, ${repeatName(saved)}.`,
      speech: `Your saved settings are ${volumeName(saved)} and ${repeatName(saved)}. Say change settings to hear the choices, or cancel.`,
      choices: [{ label: 'Change settings', to: 'adjust', say: ['change'] }, cancel],
      ...common,
    }),
    adjust,
    more,
    preview: previewStep,
    saving: {
      status: 'confirm',
      title: 'Saving…',
      speech: 'Saving your settings.',
      previewDraft: true,
      request: { kind: 'savePreferences', ok: 'saved', failed: 'saveFailed' },
      choices: [],
      ...common,
    },
    saved: ({ saved }) => ({
      status: 'arrived',
      title: 'Settings saved',
      detail: `${volumeName(saved)}, ${repeatName(saved)}.`,
      speech: `Your settings are saved: ${describers.map((name) => name(saved)).join(', ')}.`,
      choices: [{ label: 'Done', to: 'home' }],
      ...common,
    }),
    saveFailed: {
      status: 'paused',
      title: 'Not saved',
      detail: 'Your previous settings are still in use here.',
      speech:
        'I could not confirm that your changes were saved. I am still using your previous settings. You can try again or cancel.',
      choices: [{ label: 'Try again', to: 'saving' }, cancel],
      ...common,
    },
    cancelled: ({ saved }) => ({
      status: 'ready',
      title: 'Changes cancelled',
      detail: 'Your previous settings remain.',
      speech: `Changes cancelled. Your previous settings remain: ${volumeName(saved)} and ${repeatName(saved)}.`,
      choices: [{ label: 'Done', to: 'home' }],
      ...common,
    }),
  },
}
