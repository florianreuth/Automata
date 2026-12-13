// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { faExamples } from "../automata/fa/examples.ts";
import { escapeMarkup } from "../markup.ts";
import { mealyExamples } from "../automata/mealy/examples.ts";
import { faFromJson, faToJson, mealyFromJson, mealyToJson } from "./document.ts";
import { faFromFile } from "./import.ts";
import { faToJff, mealyToJff } from "./jff.ts";

const example = (id: string) => faExamples.find((e) => e.id === id)!.create();

describe("JSON documents", () => {
    it("round-trip an automaton", () => {
        const fa = example("lambda-ab");
        assert.deepEqual(faFromJson(faToJson(fa)), fa);
    });

    it("reject invalid documents with a German message", () => {
        const valid = JSON.parse(faToJson(example("ends-with-01")));
        const dangling = { ...valid, machine: { ...valid.machine, transitions: [{ id: "x", from: "nowhere", to: "nowhere", symbol: "a" }] } };
        assert.throws(() => faFromJson("{"), /kein gültiges JSON/);
        assert.throws(() => faFromJson(JSON.stringify({ ...valid, version: 99 })), /neuere Version/);
        assert.throws(() => faFromJson(JSON.stringify(dangling)), /fehlerhafte Zustände oder Übergänge/);
        for (const machine of [{ ...valid.machine, states: [null] }, { ...valid.machine, transitions: [null] }]) {
            assert.throws(() => faFromJson(JSON.stringify({ ...valid, machine })), /fehlerhafte Zustände oder Übergänge/);
        }
    });

    it("keep only the first initial state", () => {
        const fa = example("ends-with-01");
        fa.states.forEach((state) => (state.initial = true));
        assert.deepEqual(faFromJson(faToJson(fa)).states.map((state) => state.initial), fa.states.map((_, i) => i === 0));
    });

    it("rename repeated state names", () => {
        const fa = example("ends-with-01");
        const names = ["q", "q", "q_2"];
        fa.states = fa.states.slice(0, names.length).map((state, i) => ({ ...state, name: names[i] }));
        fa.transitions = [];
        assert.deepEqual(faFromJson(faToJson(fa)).states.map((state) => state.name), ["q", "q_3", "q_2"]);
    });
});

describe("Mealy documents", () => {
    it("round-trip a Mealy machine", () => {
        const machine = mealyExamples[0].create();
        assert.deepEqual(mealyFromJson(mealyToJson(machine)), machine);
    });

    it("reject other machines and broken transitions", () => {
        const valid = JSON.parse(mealyToJson(mealyExamples[0].create()));
        const withoutOutput = { ...valid, machine: { ...valid.machine, transitions: valid.machine.transitions.map(({ output: _, ...t }: Record<string, unknown>) => t) } };
        assert.throws(() => mealyFromJson(faToJson(example("ends-with-01"))), /keinen Mealy-Automaten/);
        assert.throws(() => faFromJson(mealyToJson(mealyExamples[0].create())), /keinen endlichen Automaten/);
        assert.throws(() => mealyFromJson(JSON.stringify(withoutOutput)), /fehlerhafte Zustände oder Übergänge/);
    });

    it("drop final flags", () => {
        const machine = mealyExamples[0].create();
        machine.states[0].final = true;
        assert.ok(mealyFromJson(mealyToJson(machine)).states.every((state) => !state.final));
    });
});

describe("faToJff", () => {
    it("writes λ as an empty read and escapes names", () => {
        const fa = example("lambda-ab");
        fa.states[0].name = "<q0>";
        const jff = faToJff(fa);
        assert.match(jff, /<read\/>/);
        assert.match(jff, /name="&#60;q0&#62;"/);
        assert.equal(jff.match(/<transition>/g)?.length, fa.transitions.length);
    });
});

describe("mealyToJff", () => {
    it("writes the output as transout", () => {
        const machine = mealyExamples[0].create();
        const jff = mealyToJff(machine);
        assert.match(jff, /<type>mealy<\/type>/);
        assert.match(jff, /<read>1€<\/read>\n\t+<transout>1€ back. Now go!<\/transout>/);
        assert.equal(jff.match(/<transout>/g)?.length, machine.transitions.length);
        assert.doesNotMatch(jff, /<final\/>/);
    });
});

describe("escapeMarkup", () => {
    it("escapes every character with a meaning in markup", () => {
        assert.equal(escapeMarkup(`<a href="x">'&'</a>`), "&#60;a href=&#34;x&#34;&#62;&#39;&#38;&#39;&#60;/a&#62;");
    });
});

describe("faFromFile", () => {
    it("reads native documents regardless of their name", () => {
        const fa = example("signed-binary");
        assert.deepEqual(faFromFile("Mein Automat.JSON", faToJson(fa)), fa);
    });
});
