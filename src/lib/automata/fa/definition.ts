// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { DefinitionCell, FormalDefinition } from "../definition.ts";
import { LAMBDA, naturalCompare } from "../machine.ts";
import { alphabetOf, displaySymbol, type FiniteAutomaton, initialStateOf, isDeterministic } from "./model.ts";

/** Derives A = (Q, Σ, δ, q0, F) from an automaton, with states sorted by name; λ gets its own column if used. */
export function formalDefinition(fa: FiniteAutomaton, name = "A"): FormalDefinition {
    const names = new Map(fa.states.map((state) => [state.id, state.name]));
    const states = [...fa.states].sort((a, b) => naturalCompare(a.name, b.name));
    const alphabet = alphabetOf(fa);
    const hasLambda = fa.transitions.some((t) => t.symbol === "");
    const columns = hasLambda ? [...alphabet, ""] : alphabet;
    const deterministic = isDeterministic(fa);
    const cell = (targets: string[]): DefinitionCell => {
        if (!deterministic) {
            return { kind: "set", names: targets };
        }
        return targets.length > 0 ? { kind: "state", name: targets[0] } : { kind: "none" };
    };
    return {
        name,
        title: fa.title,
        tuple: { before: ["Q", "Σ", "δ"], after: ["F"] },
        initial: initialStateOf(fa)?.name ?? null,
        sets: [
            { name: "Q", items: states.map((state) => state.name), states: true },
            { name: "Σ", items: alphabet, states: false },
            { name: "F", items: states.filter((state) => state.final).map((state) => state.name), states: true },
        ],
        tables: [
            {
                name: "δ",
                signature: deterministic ? "δ: Q × Σ → Q" : `δ: ${hasLambda ? `Q × (Σ ∪ {${LAMBDA}})` : "Q × Σ"} → 𝒫(Q)`,
                columns: columns.map(displaySymbol),
                rows: states.map((state) => ({
                    state: state.name,
                    initial: state.initial,
                    final: state.final,
                    cells: columns.map((symbol) => {
                        const targets = fa.transitions.filter((t) => t.from === state.id && t.symbol === symbol).map((t) => names.get(t.to)!);
                        return cell([...new Set(targets)].sort(naturalCompare));
                    }),
                })),
            },
        ],
        legend: "→ Startzustand, * Endzustand",
    };
}
