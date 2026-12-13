// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { createId, type Edge, type Machine, type StateNode, withSingleInitial, withUniqueNames } from "../automata/machine.ts";
import type { FaTransition, FiniteAutomaton } from "../automata/fa/model.ts";
import type { MealyMachine, MealyTransition } from "../automata/mealy/model.ts";
import { escapeMarkup } from "../markup.ts";

/** Serializes a finite automaton into the JFLAP 7 .jff format. */
export function faToJff(fa: FiniteAutomaton): string {
    return machineToJff("fa", fa, (t: FaTransition) => [textElement("read", t.symbol)]);
}

/** Serializes a Mealy machine into the JFLAP 7 .jff format. */
export function mealyToJff(machine: MealyMachine): string {
    return machineToJff("mealy", machine, (t: MealyTransition) => [textElement("read", t.input), textElement("transout", t.output)]);
}

/** Requires a browser DOMParser; throws a German Error if the file is malformed or not a finite automaton. */
export function faFromJff(xml: string, title: string): FiniteAutomaton {
    const { states, transitions } = parseJff(xml, "fa", "endliche Automaten");
    return {
        kind: "fa",
        title,
        states,
        transitions: transitions.map(({ edge, element }) => ({ ...edge, symbol: element.querySelector("read")?.textContent ?? "" })),
    };
}

/** Requires a browser DOMParser; throws a German Error if the file is malformed, not a Mealy machine or uses λ. */
export function mealyFromJff(xml: string, title: string): MealyMachine {
    const { states, transitions } = parseJff(xml, "mealy", "Mealy-Automaten");
    return {
        kind: "mealy",
        title,
        states: states.map((state) => ({ ...state, final: false })),
        transitions: transitions.map(({ edge, element }) => {
            const input = element.querySelector("read")?.textContent ?? "";
            const output = element.querySelector("transout")?.textContent ?? "";
            if (!input || !output) {
                throw new Error("Übergänge ohne Eingabe- oder Ausgabesymbol (λ) werden bei Mealy-Automaten nicht unterstützt.");
            }
            return { ...edge, input, output };
        }),
    };
}

function machineToJff<T extends Edge>(type: string, machine: Machine<T>, payload: (transition: T) => string[]): string {
    const index = new Map(machine.states.map((state, i) => [state.id, i]));
    const lines = ['<?xml version="1.0" encoding="UTF-8" standalone="no"?><!--Created with Automata.-->', "<structure>", `\t<type>${type}</type>`, "\t<automaton>"];
    for (const state of machine.states) {
        lines.push(`\t\t<state id="${index.get(state.id)}" name="${escapeMarkup(state.name)}">`);
        lines.push(`\t\t\t<x>${state.x.toFixed(1)}</x>`, `\t\t\t<y>${state.y.toFixed(1)}</y>`);
        if (state.label) {
            lines.push(`\t\t\t<label>${escapeMarkup(state.label)}</label>`);
        }
        if (state.initial) {
            lines.push("\t\t\t<initial/>");
        }
        if (state.final) {
            lines.push("\t\t\t<final/>");
        }
        lines.push("\t\t</state>");
    }
    for (const transition of machine.transitions) {
        lines.push("\t\t<transition>");
        lines.push(`\t\t\t<from>${index.get(transition.from)}</from>`, `\t\t\t<to>${index.get(transition.to)}</to>`);
        lines.push(...payload(transition).map((element) => `\t\t\t${element}`));
        lines.push("\t\t</transition>");
    }
    lines.push("\t</automaton>", "</structure>", "");
    return lines.join("\n");
}

// JFLAP writes the empty word as an empty element.
function textElement(name: string, text: string): string {
    return text === "" ? `<${name}/>` : `<${name}>${escapeMarkup(text)}</${name}>`;
}

// Reads states and the endpoints of all transitions; the caller reads the payload from each transition element.
function parseJff(xml: string, type: string, typeName: string): { states: StateNode[]; transitions: { edge: Edge; element: Element }[] } {
    const document = new DOMParser().parseFromString(xml, "application/xml");
    if (document.querySelector("parsererror")) {
        throw new Error("Die Datei ist kein gültiges XML.");
    }
    const found = document.querySelector("structure > type")?.textContent?.trim();
    if (found !== type) {
        throw new Error(`Nicht unterstützter JFLAP-Typ „${found ?? "unbekannt"}“. Hier werden nur ${typeName} (${type}) unterstützt.`);
    }
    // JFLAP 4 files list states directly below <structure>, JFLAP 7 wraps them in <automaton>.
    const ids = new Map<string, string>();
    const states = [...document.querySelectorAll("state")].map((element) => {
        const id = createId();
        ids.set(element.getAttribute("id") ?? "", id);
        const label = element.querySelector("label")?.textContent ?? undefined;
        return {
            id,
            name: element.getAttribute("name") ?? `q${element.getAttribute("id")}`,
            ...(label ? { label } : {}),
            x: Number(element.querySelector("x")?.textContent ?? 0),
            y: Number(element.querySelector("y")?.textContent ?? 0),
            initial: element.querySelector("initial") !== null,
            final: element.querySelector("final") !== null,
        };
    });
    if (!states.every((state) => Number.isFinite(state.x) && Number.isFinite(state.y))) {
        throw new Error("Ein Zustand hat keine gültige Position.");
    }
    const transitions = [...document.querySelectorAll("transition")].map((element) => {
        const from = ids.get(element.querySelector("from")?.textContent?.trim() ?? "");
        const to = ids.get(element.querySelector("to")?.textContent?.trim() ?? "");
        if (!from || !to) {
            throw new Error("Ein Übergang verweist auf einen unbekannten Zustand.");
        }
        return { edge: { id: createId(), from, to }, element };
    });
    return { states: withUniqueNames(withSingleInitial(states)), transitions };
}
