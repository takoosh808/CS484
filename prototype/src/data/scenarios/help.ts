import type { MapState, Step, StepContext, StepDefinition } from '../../engine/types.ts'
import type { Preferences } from '../user.ts'
import { getHelp, stopGuidance } from './shared.ts'

/** Fictional contacts. */
export const contacts = [
  {
    key: 'Jordan',
    field: 'contactJordan' as const,
    name: 'Jordan, your caretaker',
    short: 'Jordan',
    button: 'Jordan',
    say: ['caretaker', 'call jordan'],
  },
  {
    key: 'Desk',
    field: 'contactDesk' as const,
    name: 'the campus access desk',
    short: 'Campus access desk',
    button: 'Access desk',
    say: ['campus access desk', 'desk'],
  },
]

export type Contact = (typeof contacts)[number]

/** Only contacts the user has allowed are offered or contacted. */
export const allowedContacts = (saved: Preferences) => contacts.filter((c) => saved[c.field])

export const NO_CONTACTS =
  'You have not allowed a support contact, so I cannot send a request. You can allow one in Getting started. I do not call emergency services.'

/** The opening line of a choice of contact. */
export const contactQuestion = (allowed: Contact[]) =>
  allowed.length > 1
    ? 'Your support contacts are Jordan, your caretaker, and the campus access desk. Who would you like?'
    : `Your support contact is ${allowed[0].name}. Choose that contact, or cancel.`

/**
 * The help request used by every scenario (Phase I scenario 3).
 * Guidance stays paused throughout, and each status says only what is known.
 *
 * @param reminder Extra words for a scenario in which the location is still uncertain.
 */
export function helpSteps(reminder = '', map?: MapState): Record<string, StepDefinition> {
  const say = (text: string) => (reminder ? `${text} ${reminder}` : text)
  const choose = (c: (typeof contacts)[number]) => ({
    label: c.button,
    to: `helpConfirm${c.key}`,
    say: c.say,
    primary: false,
  })
  const cancel = (to: string) => ({ label: 'Cancel', to, say: ['stop'], exit: true })
  const base = { status: 'paused' as const, map, simulated: 'help request' as const }

  const steps: Record<string, StepDefinition> = {
    help: ({ saved }: StepContext): Step => {
      const allowed = allowedContacts(saved)
      return {
        ...base,
        status: 'confirm',
        title: allowed.length ? 'Who should help?' : 'No support contacts',
        detail: 'Guidance stays paused.',
        speech: say(allowed.length ? contactQuestion(allowed) : NO_CONTACTS),
        choices: [...allowed.map(choose), cancel('helpCancelled')],
        assumptions: ['SIM-6', 'ASM-14', 'DEC-10', 'DEC-27'],
        requirements: ['FR-7', 'FR-12', 'NFR-6'],
      }
    },
    helpCancelled: {
      ...base,
      title: 'No request sent',
      detail: 'Status: not sent.',
      speech: say('I did not contact anyone. Guidance stays paused.'),
      choices: [getHelp, stopGuidance],
      assumptions: ['DEC-11', 'DEC-12'],
      requirements: ['FR-12', 'NFR-11'],
    },
    helpEnded: {
      ...base,
      title: 'Help attempt ended',
      detail: 'Status: ended. A contact may have it.',
      speech: say(
        'The help attempt has ended. A contact may already have received your request. Guidance stays paused.',
      ),
      choices: [getHelp, stopGuidance],
      assumptions: ['DEC-11', 'DEC-12'],
      requirements: ['FR-12', 'NFR-11'],
    },
  }

  for (const contact of contacts) {
    const other = contacts.find((c) => c !== contact)!
    steps[`helpConfirm${contact.key}`] = {
      ...base,
      status: 'confirm',
      title: `Request help from ${contact.short}?`,
      detail: 'Location is off unless you share it.',
      speech: say(
        `You chose ${contact.name}. Do you want to request help? Say confirm, or confirm and share my location.`,
      ),
      choices: [
        { label: 'Confirm request', to: `helpCalling${contact.key}`, say: ['confirm', 'yes'], guarded: true },
        {
          label: 'Confirm + share',
          to: `helpCalling${contact.key}Shared`,
          say: ['confirm and share my location', 'confirm and share location'],
          guarded: true,
        },
        { label: 'Change contact', to: 'help', say: ['wrong contact'] },
        cancel('helpCancelled'),
      ],
      assumptions: ['DEC-9', 'DEC-10', 'DEC-23', 'ASM-14'],
      requirements: ['FR-12', 'NFR-9'],
    }

    for (const shared of [false, true]) {
      const suffix = `${contact.key}${shared ? 'Shared' : ''}`
      const location = shared
        ? 'Your request includes your last known location, which may be wrong.'
        : 'Your request does not include your location.'
      steps[`helpCalling${suffix}`] = {
        ...base,
        title: 'Connecting',
        detail: `Status: attempting. ${shared ? 'Location included.' : 'No location.'}`,
        speech: say(`Connecting to ${contact.name}. You are not connected yet. ${location}`),
        choices: [{ label: 'Cancel request', to: 'helpEnded', say: ['cancel', 'stop'], exit: true }],
        events: [
          { label: `${contact.short} answers`, to: `helpConnected${suffix}` },
          { label: `${contact.short} cannot be reached`, to: `helpFailed${contact.key}` },
        ],
        assumptions: ['SIM-6', 'DEC-9', 'DEC-11'],
        requirements: ['FR-12', 'NFR-11'],
      }
      steps[`helpConnected${suffix}`] = {
        ...base,
        title: 'Connected',
        detail: 'Status: connected.',
        speech: say(
          `You are connected to ${contact.name}. Describe any landmarks you notice. Being connected does not mean they know where you are.`,
        ),
        choices: [{ label: 'End call', to: 'helpEnded', say: ['hang up', 'stop'] }],
        assumptions: ['SIM-6', 'DEC-11', 'DEC-12'],
        requirements: ['FR-12', 'NFR-11'],
      }
    }

    steps[`helpFailed${contact.key}`] = ({ saved }: StepContext): Step => {
      const another = saved[other.field]
      const next = another ? other : contact
      return {
        ...base,
        title: 'Did not connect',
        detail: 'Status: failed. No answer.',
        speech: say(
          `The request to ${contact.name} did not connect. No one has answered. You can ${another ? 'try another contact' : 'try again'} or cancel.`,
        ),
        choices: [
          {
            label: another ? `Try ${other.short}` : 'Try again',
            to: `helpConfirm${next.key}`,
            say: another ? other.say : ['retry'],
          },
          cancel('helpEnded'),
        ],
        assumptions: ['SIM-6', 'DEC-11'],
        requirements: ['FR-12', 'NFR-11'],
      }
    }
  }
  return steps
}
