// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { definitionToLatex, definitionToText } from "../definition-export.ts";
import { mealyDefinition } from "./definition.ts";
import { mealyExamples } from "./examples.ts";
import { formatOutput, inputAlphabetOf, missingTransitions, outputAlphabetOf, parseTransitionPairs, transitionLabel } from "./model.ts";
import { translate } from "./simulate.ts";

const example = (id: string) => mealyExamples.find((e) => e.id === id)!.create();

describe("translate", () => {
    it("emits one output symbol per input symbol", () => {
        const machine = example("turnstile");
        const result = translate(machine, "push 1€ 1€ push");
        assert.deepEqual(result.output, ["Pay!", "Go!", "1€ back. Now go!", "Welcome."]);
        assert.equal(result.steps.length, 5);
        assert.equal(result.blocked, false);
    });

    it("splits words without spaces by the input alphabet", () => {
        const machine = example("turnstile");
        assert.deepEqual(translate(machine, "1€push").output, ["Go!", "Welcome."]);
        assert.deepEqual(translate(machine, "").output, []);
        assert.deepEqual(translate(machine, "λ").output, []);
    });

    it("detects edges in a bit string", () => {
        assert.equal(formatOutput(translate(example("edge-detector"), "0011101").output), "0010011");
    });

    it("stops where δ is undefined", () => {
        const machine = example("edge-detector");
        const result = translate(machine, "0x1");
        assert.equal(result.blocked, true);
        assert.deepEqual(result.output, ["0"]);
        assert.deepEqual(result.unknownSymbols, ["x"]);
    });

    it("does not run without an initial state", () => {
        const machine = example("turnstile");
        machine.states.forEach((state) => (state.initial = false));
        const result = translate(machine, "push");
        assert.deepEqual(result.steps, []);
        assert.equal(result.blocked, false);
    });
});

describe("parseTransitionPairs", () => {
    it("reads input/output pairs with spaces in the output", () => {
        assert.deepEqual(parseTransitionPairs(" push / Pay! , 1€/1€ back. Now go!,"), [
            { input: "push", output: "Pay!" },
            { input: "1€", output: "1€ back. Now go!" },
        ]);
        assert.deepEqual(parseTransitionPairs(""), []);
    });

    it("rejects pairs that do not form a function", () => {
        assert.match(parseTransitionPairs("a") as string, /keine Ausgabe/);
        assert.match(parseTransitionPairs("a/") as string, /Ausgabesymbol/);
        assert.match(parseTransitionPairs("/b") as string, /Eingabesymbol/);
        assert.match(parseTransitionPairs("λ/b") as string, /λ ist als Eingabe nicht erlaubt/);
        assert.match(parseTransitionPairs("a b/c") as string, /Leerzeichen/);
        assert.match(parseTransitionPairs("a/0, a/1") as string, /nur einmal/);
    });

    it("round-trips the edge label", () => {
        const pairs = [{ input: "push", output: "Pay!" }, { input: "1€", output: "Go!" }];
        assert.equal(transitionLabel(pairs), "1€/Go!, push/Pay!");
        assert.deepEqual(parseTransitionPairs(transitionLabel(pairs)), [pairs[1], pairs[0]]);
    });
});

describe("alphabets and completeness", () => {
    it("collects Σ and A", () => {
        const machine = example("turnstile");
        assert.deepEqual(inputAlphabetOf(machine), ["1€", "push"]);
        assert.deepEqual(outputAlphabetOf(machine), ["1€ back. Now go!", "Go!", "Pay!", "Welcome."]);
    });

    it("reports undefined entries of δ", () => {
        const machine = example("turnstile");
        assert.deepEqual(missingTransitions(machine), []);
        machine.transitions = machine.transitions.filter((t) => t.output !== "Welcome.");
        assert.deepEqual(missingTransitions(machine).map((m) => `${m.state.name}/${m.symbol}`), ["qoffen/push"]);
    });
});

describe("mealyDefinition", () => {
    it("tabulates δ and g like the lecture notes", () => {
        const definition = mealyDefinition(example("turnstile"));
        assert.equal(definition.initial, "qzu");
        assert.deepEqual(definition.sets.map((set) => set.name), ["Q", "Σ", "A"]);
        const [delta, g] = definition.tables;
        assert.deepEqual(delta.columns, ["1€", "push"]);
        assert.deepEqual(delta.rows.map((row) => row.state), ["qoffen", "qzu"]);
        assert.deepEqual(delta.rows[1].cells, [{ kind: "state", name: "qoffen" }, { kind: "state", name: "qzu" }]);
        assert.deepEqual(g.rows[1].cells, [{ kind: "symbol", symbol: "Go!" }, { kind: "symbol", symbol: "Pay!" }]);
    });

    it("exports both functions", () => {
        const text = definitionToText(mealyDefinition(example("turnstile")));
        assert.match(text, /^Beispiel: Drehkreuz-Automat mit Ausgabefunktion\n\nM = \(Q, Σ, A, δ, g, qzu\)\n/);
        assert.match(text, /δ und g sind dargestellt durch/);
        assert.match(text, /→ qzu +│ Go! +│ Pay!/);
        const latex = definitionToLatex(mealyDefinition(example("edge-detector")));
        assert.match(latex, /\$M = \(Q, \\Sigma, A, \\delta, g, s\)\$/);
        assert.equal(latex.match(/\\begin\{tabular\}/g)?.length, 2);
    });
});

describe("formatOutput", () => {
    it("separates multi-character symbols by spaces", () => {
        assert.equal(formatOutput(["0", "1"]), "01");
        assert.equal(formatOutput(["Pay!", "Go!"]), "Pay! Go!");
        assert.equal(formatOutput([]), "");
    });
});
