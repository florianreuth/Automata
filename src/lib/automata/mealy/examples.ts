// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { createId } from "../machine.ts";
import { type MealyMachine, OUTPUT_SEPARATOR } from "./model.ts";

/** A bundled example shown in the editor menu. */
export interface MealyExample {
    id: string;
    title: string;
    description: string;
    create: () => MealyMachine;
}

type StateSpec = [name: string, x: number, y: number, initial?: "initial"];
type TransitionSpec = [from: string, to: string, pair: string];

function build(title: string, states: StateSpec[], transitions: TransitionSpec[]): MealyMachine {
    const nodes = states.map(([name, x, y, initial]) => ({ id: createId(), name, x, y, initial: initial === "initial", final: false }));
    const idOf = (name: string) => nodes.find((node) => node.name === name)!.id;
    return {
        kind: "mealy",
        title,
        states: nodes,
        transitions: transitions.map(([from, to, pair]) => {
            const split = pair.indexOf(OUTPUT_SEPARATOR);
            return { id: createId(), from: idOf(from), to: idOf(to), input: pair.slice(0, split), output: pair.slice(split + 1) };
        }),
    };
}

export const mealyExamples: MealyExample[] = [
    {
        id: "turnstile",
        title: "Drehkreuz",
        description: "Drehkreuz mit Münzeinwurf, das auf push und 1€ mit Ausgaben wie Pay! oder Go! reagiert.",
        create: () =>
            build(
                "Beispiel: Drehkreuz-Automat mit Ausgabefunktion",
                [
                    ["qzu", 160, 220, "initial"],
                    ["qoffen", 480, 220],
                ],
                [
                    ["qzu", "qzu", "push/Pay!"],
                    ["qzu", "qoffen", "1€/Go!"],
                    ["qoffen", "qzu", "push/Welcome."],
                    ["qoffen", "qoffen", "1€/1€ back. Now go!"],
                ],
            ),
    },
    {
        id: "edge-detector",
        title: "Flankenerkennung",
        description: "Gibt für jedes Bit 1 aus, wenn es sich vom vorherigen unterscheidet, sonst 0.",
        create: () =>
            build(
                "Mealy-Automat: Flankenerkennung über {0, 1}",
                [
                    ["s", 120, 200, "initial"],
                    ["q0", 380, 80],
                    ["q1", 380, 320],
                ],
                [
                    ["s", "q0", "0/0"],
                    ["s", "q1", "1/0"],
                    ["q0", "q0", "0/0"],
                    ["q0", "q1", "1/1"],
                    ["q1", "q0", "0/1"],
                    ["q1", "q1", "1/0"],
                ],
            ),
    },
];
