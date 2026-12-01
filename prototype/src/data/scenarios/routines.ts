import type { Choice, Scenario, Step, StepContext } from '../../engine/types.ts'
import { SAMPLE_SCHEDULE } from '../routine.ts'

const rules = { assumptions: ['DEC-20', 'DEC-22', 'SIM-14'], requirements: ['FR-8', 'FR-14', 'NFR-9'] }
const done: Choice = { label: 'Done', to: 'home' }
const counted = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const home = ({ saved, trips, schedule }: StepContext): Step => {
  const on = saved.trackRoutines
  return {
    status: 'ready',
    title: `Suggestions ${on ? 'on' : 'off'}`,
    detail: `${counted(trips, 'trip')}. Schedule ${schedule ? 'imported' : 'not imported'}.`,
    speech: on
      ? `Routine tracking and suggestions are on. You have ${counted(trips, 'saved trip')}.`
      : 'Routine tracking and suggestions are off.',
    // The same choices either way: the server and the suggestion rule enforce "off".
    choices: [
      {
        label: on ? 'Stop tracking' : 'Start tracking',
        to: 'saving',
        update: ({ draft }) => ({ ...draft, trackRoutines: !on }),
        primary: false,
      },
      { label: 'Get suggestion', to: 'suggest', say: ['suggest', 'what is next'] },
      { label: 'Import schedule', to: 'importing' },
      { label: 'Log a trip', to: 'logTrip' },
      {
        label: saved.timedSuggestions ? 'Stop 8:45 alert' : 'Alert at 8:45',
        to: 'saving',
        update: ({ draft }) => ({ ...draft, timedSuggestions: !draft.timedSuggestions }),
        primary: false,
      },
      { label: 'Delete history', to: 'confirmDelete' },
    ],
    events: [{ label: 'The clock reaches 8:45', to: 'timeUp' }],
    ...rules,
    assumptions: [...rules.assumptions, 'DEC-29'],
  }
}

const waiting = (title: string, speech: string, request: Step['request']): Step => ({
  status: 'confirm',
  title,
  speech,
  choices: [],
  request,
  ...rules,
})

const message = (status: Step['status'], title: string, speech: string): Step => ({
  status,
  title,
  speech,
  choices: [done],
  ...rules,
})

const suggest = ({ saved, suggestion }: StepContext): Step => {
  if (!suggestion) {
    return message(
      'ready',
      'No suggestion',
      saved.trackRoutines
        ? 'I have no suggestion yet. Import a schedule, or go to the same room at least twice.'
        : 'Suggestions are off because routine tracking is off.',
    )
  }
  return {
    status: 'confirm',
    title: `Go to ${suggestion.destination}?`,
    detail: 'A suggestion only.',
    speech: `You may want ${suggestion.destination} next, because ${suggestion.reason}. Do you want it?`,
    choices: [
      { label: 'Yes', to: 'accepted' },
      { label: 'No thanks', to: 'home', say: ['no'] },
    ],
    ...rules,
  }
}

/** The user's configured time arrives (Phase II WRS operation OP-08). */
const timeUp = (context: StepContext): Step => {
  if (context.saved.timedSuggestions && context.suggestion) return suggest(context)
  const why = !context.saved.timedSuggestions
    ? 'The 8:45 alert is off.'
    : context.saved.trackRoutines
      ? 'I have nothing to suggest yet.'
      : 'Suggestions are off because routine tracking is off.'
  return message('ready', 'No timed suggestion', why)
}

const accepted = ({ suggestion }: StepContext): Step =>
  message(
    'ready',
    'Destination chosen',
    `${suggestion?.destination ?? 'The room'} is chosen. I have not started guidance. Start it when you are ready.`,
  )

const recording = (room: string): Step =>
  waiting('Saving trip…', `Logging a trip to ${room}.`, {
    kind: 'recordTrip',
    destination: room,
    ok: 'recorded',
    skipped: 'notRecorded',
    failed: 'failed',
  })

export const routines: Scenario = {
  id: 'routines',
  title: 'Routine suggestions',
  demo: {
    requirements: 'FR-8, FR-14, NFR-9',
    howToRun:
      'With tracking off, ask for a suggestion: there is none. Start tracking, import the schedule, and ask again. Choose Alert at 8:45, then make the clock reach 8:45. Log a trip to see the suggestion move on. Delete history, then log the same room twice.',
  },
  start: 'home',
  steps: {
    home,
    saving: waiting('Saving…', 'Saving your choice.', { kind: 'savePreferences', ok: 'home', failed: 'failed' }),
    suggest,
    timeUp,
    accepted,
    importing: waiting('Importing…', 'Importing the sample schedule.', {
      kind: 'importSchedule',
      ok: 'imported',
      skipped: 'importSkipped',
      failed: 'failed',
    }),
    imported: message('ready', 'Schedule imported', `Imported: ${SAMPLE_SCHEDULE.join(', then ')}.`),
    importSkipped: message('paused', 'Not imported', 'Routine tracking is off, so I did not save the schedule.'),
    logTrip: {
      status: 'confirm',
      title: 'Which room?',
      detail: 'Log a trip you made.',
      speech: 'Which room did you go to?',
      choices: [
        ...[0, 1, 2].map((floor) => ({
          label: `Room ${floor * 100 + 40}`,
          to: `record_${floor}`,
          say: [`${floor * 100 + 40}`],
          primary: false,
        })),
        { label: 'Cancel', to: 'home', say: ['stop'], exit: true },
      ],
      ...rules,
    },
    record_0: recording('Room 40'),
    record_1: recording('Room 140'),
    record_2: recording('Room 240'),
    recorded: message('ready', 'Trip saved', 'This trip was saved to your history.'),
    notRecorded: message('ready', 'Nothing saved', 'Routine tracking is off, so this trip was not saved.'),
    confirmDelete: {
      status: 'confirm',
      title: 'Delete history?',
      detail: 'Removes trips and schedule.',
      speech: 'This removes every saved trip and your imported schedule.',
      choices: [
        { label: 'Delete', to: 'deleting', say: ['yes'], guarded: true },
        { label: 'Cancel', to: 'home', say: ['stop'], exit: true },
      ],
      ...rules,
    },
    deleting: waiting('Deleting…', 'Deleting your history.', { kind: 'deleteTrips', ok: 'deleted', failed: 'failed' }),
    deleted: message('ready', 'History deleted', 'Your trips and schedule were deleted.'),
    failed: message('paused', 'Not confirmed', 'I could not confirm that. Please check and try again.'),
  },
}
