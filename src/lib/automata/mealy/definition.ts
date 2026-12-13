// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { DefinitionCell, DefinitionTable, FormalDefinition } from "../definition.ts";
import { naturalCompare } from "../machine.ts";
import { initialStateOf, inputAlphabetOf, type MealyMachine, type MealyTransition, outputAlphabetOf, transitionFor } from "./model.ts";

/** Derives M = (Q, Σ, A, δ, g, q0) with δ and g as tables, states sorted by name. */
export function mealyDefinition(machine: MealyMachine, name = "M"): FormalDefinition {
    const names = new Map(machine.states.map((state) => [state.id, state.name]));
    const states = [...machine.states].sort((a, b) => naturalCompare(a.name, b.name));
    const inputs = inputAlphabetOf(machine);
    const table = (tableName: string, signature: string, cell: (t: MealyTransition) => DefinitionCell): DefinitionTable => ({
        name: tableName,
        signature,
        columns: inputs,
        rows: states.map((state) => ({
            state: state.name,
            initial: state.initial,
            final: false,
            cells: inputs.map((symbol) => {
                const transition = transitionFor(machine, state.id, symbol);
                return transition ? cell(transition) : { kind: "none" };
            }),
        })),
    });
    return {
        name,
        title: machine.title,
        tuple: { before: ["Q", "Σ", "A", "δ", "g"], after: [] },
        initial: initialStateOf(machine)?.name ?? null,
        sets: [
            { name: "Q", items: states.map((state) => state.name), states: true },
            { name: "Σ", items: inputs, states: false },
            { name: "A", items: outputAlphabetOf(machine), states: false },
        ],
        tables: [
            table("δ", "δ: Q × Σ → Q", (t) => ({ kind: "state", name: names.get(t.to)! })),
            table("g", "g: Q × Σ → A", (t) => ({ kind: "symbol", symbol: t.output })),
        ],
        legend: "→ Startzustand",
    };
}
