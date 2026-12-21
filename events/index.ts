// ─────────────────────────────────────────
// Cumhur — Event Pool Index
// Loads all static event JSON files
// ─────────────────────────────────────────

import { GameEvent } from '../engine/types';

import economicEvents from './economic.json';
import militaryEvents from './military.json';
import politicalEvents from './political.json';
import mafiaEvents from './mafia.json';
import deepStateEvents from './foreign.json';
import opportunityEvents from './opportunity.json';
import socialEvents from './social.json';
import expansionEvents from './expansion.json';
import secondTerm from './secondTerm.json';
import { followUps } from './followUps';

/**
 * Full event pool - all events from all categories.
 * Each event is imported from its corresponding JSON file and
 * typed as GameEvent[].
 */
export const EVENT_POOL: GameEvent[] = [
    ...(economicEvents as unknown as GameEvent[]),
    ...(militaryEvents as unknown as GameEvent[]),
    ...(politicalEvents as unknown as GameEvent[]),
    ...(mafiaEvents as unknown as GameEvent[]),
    ...(deepStateEvents as unknown as GameEvent[]),
    ...(opportunityEvents as unknown as GameEvent[]),
    ...(socialEvents as unknown as GameEvent[]),
    ...(expansionEvents as unknown as GameEvent[]),
    ...(secondTerm as unknown as GameEvent[]),
    ...followUps,
];

/**
 * Get events filtered by category.
 */
export function getEventsByCategory(category: string): GameEvent[] {
    return EVENT_POOL.filter((e) => e.category === category);
}

/**
 * Get total event count.
 */
export function getEventPoolSize(): number {
    return EVENT_POOL.length;
}

export default EVENT_POOL;
