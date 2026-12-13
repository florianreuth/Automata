// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { createId } from "../automata/machine.ts";
import { createMealyMachine, type MealyMachine, type MealyTransition, parseTransitionPairs, transitionLabel } from "../automata/mealy/model.ts";
import type { EdgeGroup } from "../graph/edges.ts";
import { MachineEditor } from "./machine-editor.svelte.ts";

/** Reactive editing state of one Mealy machine, including undo/redo; keeps δ and g functional. */
export class MealyEditor extends MachineEditor<MealyTransition, MealyMachine> {
    machine = $state<MealyMachine>(createMealyMachine());
    readonly edgeHint = "z. B. push/Pay!, 1€/Go!";

    constructor(initial?: MealyMachine) {
        super();
        if (initial) {
            this.machine = initial;
        }
    }

    edgeLabel(group: EdgeGroup<MealyTransition>): string {
        return transitionLabel(group.transitions);
    }

    edgeText(from: string, to: string): string {
        return transitionLabel(this.machine.transitions.filter((t) => t.from === from && t.to === to));
    }

    applyEdgeText(from: string, to: string, text: string): string | null {
        const pairs = parseTransitionPairs(text);
        if (typeof pairs === "string") {
            return pairs;
        }
        const others = this.machine.transitions.filter((t) => t.from !== from || t.to !== to);
        const conflict = pairs.find((pair) => others.some((t) => t.from === from && t.input === pair.input));
        if (conflict) {
            const name = this.state(from)?.name ?? "?";
            return `Aus „${name}“ führt bereits ein anderer Übergang mit „${conflict.input}“.`;
        }
        if (this.edgeText(from, to) !== transitionLabel(pairs)) {
            this.change(() => {
                this.machine.transitions = [...others, ...pairs.map((pair) => ({ id: createId(), from, to, ...pair }))];
            });
        }
        this.selection = pairs.length > 0 ? { kind: "edge", from, to } : null;
        return null;
    }
}
