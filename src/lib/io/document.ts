// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { FaTransition, FiniteAutomaton } from "../automata/fa/model.ts";
import { type Edge, type Machine, type StateNode, withSingleInitial, withUniqueNames } from "../automata/machine.ts";
import type { MealyMachine, MealyTransition } from "../automata/mealy/model.ts";

const FORMAT = "automata";
const VERSION = 1;

export function faToJson(fa: FiniteAutomaton): string {
    return machineToJson(fa);
}

/** @throws Error with a German message if the document is invalid */
export function faFromJson(json: string): FiniteAutomaton {
    const machine = machineFromJson(json, "fa", "Die Datei enthält keinen endlichen Automaten.", (t) => typeof t.symbol === "string");
    return {
        kind: "fa",
        title: typeof machine.title === "string" ? machine.title : "Unbenannter Automat",
        states: machine.states,
        transitions: machine.transitions as FaTransition[],
    };
}

export function mealyToJson(machine: MealyMachine): string {
    return machineToJson(machine);
}

/** @throws Error with a German message if the document is invalid */
export function mealyFromJson(json: string): MealyMachine {
    const machine = machineFromJson(json, "mealy", "Die Datei enthält keinen Mealy-Automaten.", (t) => typeof t.input === "string" && typeof t.output === "string");
    return {
        kind: "mealy",
        title: typeof machine.title === "string" ? machine.title : "Unbenannter Mealy-Automat",
        // Mealy machines have no final states, a stray flag would still draw a ring.
        states: machine.states.map((state) => ({ ...state, final: false })),
        transitions: machine.transitions as MealyTransition[],
    };
}

function machineToJson(machine: Machine): string {
    return JSON.stringify({ format: FORMAT, version: VERSION, machine }, null, 2);
}

// Checks the envelope, the states and that every transition connects known states; the payload is checked by isTransition.
function machineFromJson(
    json: string,
    kind: string,
    wrongKind: string,
    isTransition: (t: Record<string, unknown>) => boolean,
): { title: unknown; states: StateNode[]; transitions: Edge[] } {
    let data: unknown;
    try {
        data = JSON.parse(json);
    } catch {
        throw new Error("Die Datei ist kein gültiges JSON.");
    }
    const document = data as { format?: unknown; version?: unknown; machine?: Partial<Machine<Edge>> };
    if (document.format !== FORMAT || typeof document.version !== "number" || document.version > VERSION) {
        throw new Error("Unbekanntes Dateiformat oder neuere Version.");
    }
    const machine = document.machine;
    if (machine?.kind !== kind || !Array.isArray(machine.states) || !Array.isArray(machine.transitions)) {
        throw new Error(wrongKind);
    }
    const statesValid = machine.states.every(
        (s) => isObject(s) && typeof s.id === "string" && typeof s.name === "string" && Number.isFinite(s.x) && Number.isFinite(s.y),
    );
    const ids = new Set(statesValid ? machine.states.map((state) => state.id) : []);
    const valid = statesValid && machine.transitions.every((t) => isObject(t) && ids.has(t.from) && ids.has(t.to) && isTransition(t as unknown as Record<string, unknown>));
    if (!valid) {
        throw new Error("Die Datei enthält fehlerhafte Zustände oder Übergänge.");
    }
    const states = machine.states.map((s) => ({ ...s, initial: Boolean(s.initial), final: Boolean(s.final) }));
    return { title: machine.title, states: withUniqueNames(withSingleInitial(states)), transitions: machine.transitions };
}

function isObject(value: unknown): boolean {
    return typeof value === "object" && value !== null;
}
