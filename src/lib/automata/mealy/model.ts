// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { type Edge, EPSILON, LAMBDA, type Machine, naturalCompare, type StateNode } from "../machine.ts";

/** Separates input and output symbol in an edge label such as "push/Pay!". */
export const OUTPUT_SEPARATOR = "/";
/** Separates several input/output pairs on one edge. */
export const PAIR_SEPARATOR = ",";

/** One entry of δ and g: reading input in from moves to to and emits output. */
export interface MealyTransition extends Edge {
    input: string;
    output: string;
}

/** A Mealy machine M = (Q, Σ, A, δ, g, q0); it has no final states. */
export interface MealyMachine extends Machine<MealyTransition> {
    kind: "mealy";
}

export type TransitionPair = Pick<MealyTransition, "input" | "output">;

export function createMealyMachine(title = "Unbenannter Mealy-Automat"): MealyMachine {
    return { kind: "mealy", title, states: [], transitions: [] };
}

/** Sorted input alphabet Σ, collected from all transitions. */
export function inputAlphabetOf(machine: MealyMachine): string[] {
    return [...new Set(machine.transitions.map((t) => t.input))].sort(naturalCompare);
}

/** Sorted output alphabet A, collected from all transitions. */
export function outputAlphabetOf(machine: MealyMachine): string[] {
    return [...new Set(machine.transitions.map((t) => t.output))].sort(naturalCompare);
}

export function initialStateOf(machine: MealyMachine): StateNode | undefined {
    return machine.states.find((state) => state.initial);
}

/** The transition for δ(state, input) and g(state, input); undefined where δ is not defined. */
export function transitionFor(machine: MealyMachine, state: string, input: string): MealyTransition | undefined {
    return machine.transitions.find((t) => t.from === state && t.input === input);
}

/** State/symbol pairs for which δ and g are undefined, so a run stops there. */
export function missingTransitions(machine: MealyMachine): { state: StateNode; symbol: string }[] {
    const alphabet = inputAlphabetOf(machine);
    return [...machine.states]
        .sort((a, b) => naturalCompare(a.name, b.name))
        .flatMap((state) => alphabet.filter((symbol) => !transitionFor(machine, state.id, symbol)).map((symbol) => ({ state, symbol })));
}

/** Formats transitions as an edge label such as "1€/Go!, push/Pay!", sorted by input. */
export function transitionLabel(transitions: readonly TransitionPair[]): string {
    return [...transitions]
        .sort((a, b) => naturalCompare(a.input, b.input))
        .map((t) => `${t.input}${OUTPUT_SEPARATOR}${t.output}`)
        .join(`${PAIR_SEPARATOR} `);
}

/**
 * Parses an edge label such as "push/Pay!, 1€/Go!" into input/output pairs; outputs may contain spaces.
 * @returns the pairs, or a German error message
 */
export function parseTransitionPairs(text: string): TransitionPair[] | string {
    const pairs: TransitionPair[] = [];
    for (const part of text.split(PAIR_SEPARATOR).map((p) => p.trim()).filter((p) => p.length > 0)) {
        const split = part.indexOf(OUTPUT_SEPARATOR);
        if (split < 0) {
            return `„${part}“ hat keine Ausgabe – Form: Eingabe${OUTPUT_SEPARATOR}Ausgabe.`;
        }
        const input = part.slice(0, split).trim();
        const output = part.slice(split + 1).trim();
        if (input === LAMBDA || input === EPSILON) {
            return "Ein Mealy-Automat liest in jedem Schritt ein Symbol, λ ist als Eingabe nicht erlaubt.";
        }
        if (!input || !output) {
            return `In „${part}“ fehlt das ${input ? "Ausgabesymbol" : "Eingabesymbol"}.`;
        }
        if (/\s/.test(input)) {
            return `Das Eingabesymbol „${input}“ darf keine Leerzeichen enthalten.`;
        }
        if (pairs.some((pair) => pair.input === input)) {
            return `Das Eingabesymbol „${input}“ darf nur einmal vorkommen.`;
        }
        pairs.push({ input, output });
    }
    return pairs;
}

/** Joins output symbols to a word: directly if all are single characters, otherwise separated by spaces. */
export function formatOutput(symbols: readonly string[]): string {
    return symbols.join(symbols.every((symbol) => [...symbol].length === 1) ? "" : " ");
}
