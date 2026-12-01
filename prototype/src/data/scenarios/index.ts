import type { Scenario } from '../../engine/types.ts'
import { blockedHallway } from './blockedHallway.ts'
import { classroom } from './classroom.ts'
import { gettingStarted } from './gettingStarted.ts'
import { lostVisitor } from './lostVisitor.ts'
import { routines } from './routines.ts'
import { settings } from './settings.ts'
import { wrsTests } from './wrsTests.ts'

/** The Phase I AS-IS and TO-BE scenarios. */
export const slideScenarios: Scenario[] = [classroom, blockedHallway, lostVisitor, settings]
export { wrsTests }

export const scenarios: Scenario[] = [...slideScenarios, ...wrsTests, gettingStarted, routines]
