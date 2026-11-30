import type { Scenario } from '../engine/types.ts'

/** A short flow that exercises the engine. The slide scenarios replace it from Sprint 2. */
export const sampleFlow: Scenario = {
  id: 'sample',
  title: 'Sample flow (engine check)',
  asIs: {
    user: 'Sample user',
    goal: 'Check that the simulator works',
    story: ['This is a placeholder, not one of the Phase I scenarios.', 'The classroom trip comes next.'],
  },
  start: 'home',
  steps: {
    home: {
      status: 'ready',
      title: 'Where to?',
      detail: 'Start a short sample trip.',
      speech: 'THEIA is ready. Say, start sample trip.',
      choices: [{ label: 'Start sample trip', to: 'confirm', say: ['start'] }],
      assumptions: ['SIM-3', 'SIM-4'],
      requirements: ['FR-1'],
    },
    confirm: {
      status: 'confirm',
      title: 'Go to the sample room?',
      detail: 'Starting from the building entrance.',
      speech: 'You are at the building entrance. Your destination is the sample room. Is that correct?',
      choices: [
        { label: 'Yes, start', to: 'guiding', say: ['yes', 'confirm', 'start'] },
        { label: 'Cancel', to: 'home', say: ['no', 'stop'] },
      ],
      assumptions: ['ASM-1', 'ASM-2', 'SIM-1'],
      requirements: ['FR-1', 'FR-2'],
    },
    guiding: {
      status: 'guiding',
      title: 'Walk ahead 10 steps, then turn left',
      speech: 'Walk ahead 10 steps, then turn left.',
      haptic: 'left',
      choices: [{ label: 'Stop guidance', to: 'home', say: ['stop'] }],
      events: [
        { label: 'User reaches the room', to: 'arrived' },
        { label: 'Location becomes uncertain', to: 'uncertain' },
      ],
      assumptions: ['ASM-3', 'SIM-1', 'SIM-2'],
      requirements: ['FR-4', 'NFR-3'],
    },
    uncertain: {
      status: 'paused',
      title: 'Guidance paused',
      detail: 'Your location is uncertain.',
      speech: 'I am not sure where you are. Guidance is paused.',
      choices: [{ label: 'Stop guidance', to: 'home', say: ['stop'] }],
      events: [{ label: 'Location is confirmed again', to: 'guiding' }],
      assumptions: ['DEC-1', 'SIM-1'],
      requirements: ['FR-9', 'NFR-7'],
    },
    arrived: {
      status: 'arrived',
      title: 'You have arrived',
      detail: 'Sample room.',
      speech: 'You have arrived at the sample room.',
      haptic: 'arrived',
      choices: [{ label: 'Done', to: 'home', say: ['finish'] }],
      assumptions: ['SIM-1', 'SIM-2'],
      requirements: ['FR-4'],
    },
  },
}

export const scenarios: Scenario[] = [sampleFlow]
