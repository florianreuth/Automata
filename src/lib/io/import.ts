// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { FiniteAutomaton } from "../automata/fa/model.ts";
import type { MealyMachine } from "../automata/mealy/model.ts";
import { faFromJson, mealyFromJson } from "./document.ts";
import { faFromJff, mealyFromJff } from "./jff.ts";

/** Value for the accept attribute of a file input that offers every importable format. */
export const AUTOMATON_FILE_TYPES = ".json,.jff,application/json";

/** Reads .jff files as JFLAP, titled after the file name, anything else as native JSON; throws a German Error if invalid. */
export function faFromFile(name: string, text: string): FiniteAutomaton {
    return fromFile(name, text, faFromJff, faFromJson);
}

/** Like {@link faFromFile}, for Mealy machines. */
export function mealyFromFile(name: string, text: string): MealyMachine {
    return fromFile(name, text, mealyFromJff, mealyFromJson);
}

function fromFile<M>(name: string, text: string, fromJff: (xml: string, title: string) => M, fromJson: (json: string) => M): M {
    return name.toLowerCase().endsWith(".jff") ? fromJff(text, name.replace(/\.[^.]+$/, "")) : fromJson(text);
}
