<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts">
    import { formatSet } from "../../lib/automata/machine.ts";
    import { initialStateOf, inputAlphabetOf, type MealyMachine, missingTransitions, outputAlphabetOf } from "../../lib/automata/mealy/model.ts";

    interface Props {
        machine: MealyMachine;
    }

    let { machine }: Props = $props();

    const initial = $derived(initialStateOf(machine));
    const missing = $derived(missingTransitions(machine));
</script>

<section class="panel">
    <dl class="facts">
        <dt>Typ</dt>
        <dd>{missing.length === 0 ? "Mealy-Automat, vollständig" : "Mealy-Automat, partiell"}</dd>
        <dt>Zustände</dt>
        <dd>{machine.states.length}</dd>
        <dt>Übergänge</dt>
        <dd>{machine.transitions.length}</dd>
        <dt>Eingabealphabet Σ</dt>
        <dd class="mono">{formatSet(inputAlphabetOf(machine))}</dd>
        <dt>Ausgabealphabet A</dt>
        <dd class="mono">{formatSet(outputAlphabetOf(machine))}</dd>
        <dt>Startzustand</dt>
        <dd class="mono">{initial?.name ?? "–"}</dd>
    </dl>

    {#if machine.states.length > 0 && !initial}
        <p class="note warn">Es ist kein Startzustand festgelegt.</p>
    {/if}
    {#if missing.length > 0}
        <p class="note warn">
            δ und g sind nicht vollständig definiert:
            <span class="mono">{missing.slice(0, 6).map((m) => `(${m.state.name}, ${m.symbol})`).join(", ")}{missing.length > 6 ? ` und ${missing.length - 6} weitere` : ""}</span>.
            Die Übersetzung bricht dort ab.
        </p>
    {/if}
    <p class="hint">Ein Mealy-Automat hat keine Endzustände, er übersetzt jedes Eingabesymbol in ein Ausgabesymbol. δ und g als Tabellen zeigt „Formale Definition“.</p>
</section>
