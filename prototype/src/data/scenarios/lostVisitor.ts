import type { Choice, MapState, Scenario } from '../../engine/types.ts'
import { places } from '../building.ts'
import { helpSteps } from './help.ts'
import { getHelp, stopGuidance, stoppedStep } from './shared.ts'

const restart: Choice = { label: 'Start over', to: 'lost', say: ['restart'] }
const unknown: MapState = { floor: 0, user: places.nearElevator, uncertain: true }
const whereAmI: Choice = { label: 'Where am I?', to: 'stillLost', say: ['where am i'] }

export const lostVisitor: Scenario = {
  id: 'lost-visitor',
  title: '3. Lost visitor',
  asIs: {
    user: 'A visually impaired visitor in an unfamiliar building',
    goal: 'Reach someone who can help them get oriented',
    story: [
      'The visitor loses track of their location while trying to find a room.',
      'They stop, but cannot confidently describe the hallway they are in.',
      'They try to find someone nearby who can help them get oriented.',
      'The visitor cannot continue confidently and has no clear confirmation that help is coming.',
    ],
  },
  start: 'lost',
  steps: {
    lost: {
      status: 'paused',
      title: 'Location uncertain',
      detail: 'Guidance is paused.',
      speech:
        'I am not sure where you are. Guidance is paused. My last known point was the hall near the elevator and stairs. It may be out of date. Say help to reach a support contact.',
      map: unknown,
      simulated: 'location loss',
      choices: [getHelp, whereAmI, stopGuidance],
      assumptions: ['DEC-1', 'DEC-25', 'SIM-1', 'ASM-8'],
      requirements: ['FR-9', 'NFR-7'],
    },
    stillLost: {
      status: 'paused',
      title: 'Location still uncertain',
      detail: 'THEIA will not guess.',
      speech:
        'I still do not know where you are, and I will not guess. My last known point was the hall near the elevator and stairs. It may be out of date. You can get help or stop.',
      map: unknown,
      simulated: 'location loss',
      choices: [getHelp, stopGuidance],
      assumptions: ['DEC-1', 'DEC-25', 'SIM-1'],
      requirements: ['FR-9'],
    },
    stopped: stoppedStep(restart),
    ...helpSteps('Your location is still uncertain.', unknown),
  },
}
