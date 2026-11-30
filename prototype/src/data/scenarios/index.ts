import type { Scenario } from '../../engine/types.ts'
import { blockedHallway } from './blockedHallway.ts'
import { classroom } from './classroom.ts'
import { lostVisitor } from './lostVisitor.ts'
import { settings } from './settings.ts'

export const scenarios: Scenario[] = [classroom, blockedHallway, lostVisitor, settings]
