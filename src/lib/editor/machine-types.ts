// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { FormalDefinition } from "../automata/definition.ts";
import { formalDefinition } from "../automata/fa/definition.ts";
import { faExamples } from "../automata/fa/examples.ts";
import { createFiniteAutomaton, type FiniteAutomaton } from "../automata/fa/model.ts";
import type { Machine } from "../automata/machine.ts";
import { mealyDefinition } from "../automata/mealy/definition.ts";
import { mealyExamples } from "../automata/mealy/examples.ts";
import { createMealyMachine, type MealyMachine } from "../automata/mealy/model.ts";
import { faFromJson, faToJson, mealyFromJson, mealyToJson } from "../io/document.ts";
import { faFromFile, mealyFromFile } from "../io/import.ts";
import { faToJff, mealyToJff } from "../io/jff.ts";

/** Everything the generic graph workbench needs to create, store, exchange and describe one kind of machine. */
export interface MachineType<M extends Machine> {
    /** Module name shown in the header. */
    module: string;
    autosaveKey: string;
    create: () => M;
    examples: readonly { title: string; description: string; create: () => M }[];
    toJson: (machine: M) => string;
    /** @throws Error with a German message if the document is invalid */
    fromJson: (json: string) => M;
    toJff: (machine: M) => string;
    /** Reads native JSON or JFLAP depending on the file name; throws a German Error if invalid. */
    fromFile: (name: string, text: string) => M;
    define: (machine: M, name: string) => FormalDefinition;
    /** Identifier proposed for the formal definition, e.g. A. */
    definitionName: string;
}

export const FA_TYPE: MachineType<FiniteAutomaton> = {
    module: "Endlicher Automat",
    autosaveKey: "automata:fa:autosave",
    create: createFiniteAutomaton,
    examples: faExamples,
    toJson: faToJson,
    fromJson: faFromJson,
    toJff: faToJff,
    fromFile: faFromFile,
    define: formalDefinition,
    definitionName: "A",
};

export const MEALY_TYPE: MachineType<MealyMachine> = {
    module: "Mealy-Automat",
    autosaveKey: "automata:mealy:autosave",
    create: createMealyMachine,
    examples: mealyExamples,
    toJson: mealyToJson,
    fromJson: mealyFromJson,
    toJff: mealyToJff,
    fromFile: mealyFromFile,
    define: mealyDefinition,
    definitionName: "M",
};
