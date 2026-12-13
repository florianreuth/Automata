// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { tokenizeWord } from "../fa/simulate.ts";
import { initialStateOf, inputAlphabetOf, type MealyMachine, type MealyTransition, transitionFor } from "./model.ts";

/** The state after reading a prefix of the input and the transition that led there (null for the initial state). */
export interface MealyStep {
    state: string;
    transition: MealyTransition | null;
}

export interface TranslationResult {
    input: string[];
    /** One step per consumed symbol after the initial state; empty without an initial state. */
    steps: MealyStep[];
    /** Output symbol emitted per consumed input symbol. */
    output: string[];
    /** True if the run stopped early because δ is undefined for the current state and symbol. */
    blocked: boolean;
    /** Symbols of the input that are not part of the input alphabet. */
    unknownSymbols: string[];
}

/** Translates a word, split like in a finite automaton, into the sequence of output symbols. */
export function translate(machine: MealyMachine, word: string): TranslationResult {
    const alphabet = inputAlphabetOf(machine);
    const input = tokenizeWord(word, alphabet);
    const unknownSymbols = [...new Set(input.filter((symbol) => !alphabet.includes(symbol)))];
    const initial = initialStateOf(machine);
    if (!initial) {
        return { input, steps: [], output: [], blocked: false, unknownSymbols };
    }
    const steps: MealyStep[] = [{ state: initial.id, transition: null }];
    for (const symbol of input) {
        const transition = transitionFor(machine, steps.at(-1)!.state, symbol);
        if (!transition) {
            break;
        }
        steps.push({ state: transition.to, transition });
    }
    return {
        input,
        steps,
        output: steps.flatMap((step) => (step.transition ? [step.transition.output] : [])),
        blocked: steps.length <= input.length,
        unknownSymbols,
    };
}
