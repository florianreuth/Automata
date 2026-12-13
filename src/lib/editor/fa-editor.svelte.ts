// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { createId } from "../automata/machine.ts";
import { compareSymbols, createFiniteAutomaton, type FaTransition, type FiniteAutomaton, formatSymbols, parseSymbols, transitionLabel } from "../automata/fa/model.ts";
import type { EdgeGroup } from "../graph/edges.ts";
import { MachineEditor } from "./machine-editor.svelte.ts";

/** Reactive editing state of one finite automaton, including undo/redo. */
export class FaEditor extends MachineEditor<FaTransition, FiniteAutomaton> {
    machine = $state<FiniteAutomaton>(createFiniteAutomaton());
    readonly edgeHint = "z. B. 0, 1, hallo – leer für λ";

    constructor(initial?: FiniteAutomaton) {
        super();
        if (initial) {
            this.machine = initial;
        }
    }

    toggleFinal(id: string): void {
        const state = this.state(id);
        if (state) {
            this.change(() => {
                state.final = !state.final;
            });
        }
    }

    edgeLabel(group: EdgeGroup<FaTransition>): string {
        return transitionLabel(group.transitions);
    }

    edgeText(from: string, to: string): string {
        const symbols = this.machine.transitions.filter((t) => t.from === from && t.to === to).map((t) => t.symbol);
        return formatSymbols(symbols);
    }

    applyEdgeText(from: string, to: string, text: string): string | null {
        const symbols = parseSymbols(text);
        const existing = this.machine.transitions.filter((t) => t.from === from && t.to === to);
        const unchanged = existing.length === symbols.length && existing.every((t) => symbols.includes(t.symbol));
        if (!unchanged) {
            this.change(() => {
                const others = this.machine.transitions.filter((t) => t.from !== from || t.to !== to);
                const created = symbols.sort(compareSymbols).map((symbol) => ({ id: createId(), from, to, symbol }));
                this.machine.transitions = [...others, ...created];
            });
        }
        this.selection = { kind: "edge", from, to };
        return null;
    }
}
