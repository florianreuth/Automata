<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts">
    import { formatOutput, type MealyMachine } from "../../lib/automata/mealy/model.ts";
    import { translate } from "../../lib/automata/mealy/simulate.ts";

    interface Props {
        machine: MealyMachine;
    }

    let { machine }: Props = $props();

    let words = $state("");

    const results = $derived(
        words
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
            .map((line) => {
                const result = translate(machine, line);
                return { line, output: formatOutput(result.output) || "λ", blocked: result.blocked };
            }),
    );
</script>

<section class="panel">
    <label class="field">
        <span>Ein Wort pro Zeile, λ für das leere Wort</span>
        <textarea bind:value={words} rows="7" spellcheck="false"></textarea>
    </label>

    {#if results.length > 0}
        <table class="data-table wide">
            <thead>
                <tr>
                    <th scope="col">Eingabe</th>
                    <th scope="col">Ausgabe</th>
                </tr>
            </thead>
            <tbody>
                {#each results as result, i (i)}
                    <tr>
                        <td class="mono">{result.line}</td>
                        <td class="mono" class:blocked={result.blocked}>{result.output}{result.blocked ? " (abgebrochen)" : ""}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
    {/if}
</section>

<style>
    textarea {
        resize: vertical;
        font-family: var(--mono);
    }

    td {
        overflow-wrap: anywhere;
    }

    .blocked {
        color: var(--danger);
    }
</style>
