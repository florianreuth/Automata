<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts">
    import { formatOutput, type MealyMachine } from "../../lib/automata/mealy/model.ts";
    import { translate } from "../../lib/automata/mealy/simulate.ts";
    import type { Highlight } from "../../lib/editor/graph-editor.ts";
    import { edgeKey } from "../../lib/graph/edges.ts";
    import { tooltip } from "../../lib/ui/tooltip.ts";

    interface Props {
        machine: MealyMachine;
        /** Receives the states and edge keys to highlight, or null when no simulation is running. */
        onhighlight: (highlight: Highlight | null) => void;
    }

    let { machine, onhighlight }: Props = $props();

    let input = $state("");
    let step = $state(0);
    let running = $state(false);

    const result = $derived(translate(machine, input));
    const names = $derived(new Map(machine.states.map((state) => [state.id, state.name])));
    const hasInitial = $derived(result.steps.length > 0);
    // A blocked run has fewer steps than symbols; stepping past its last step shows where it stopped.
    const reached = $derived(Math.min(step, result.steps.length - 1));
    const current = $derived(result.steps[reached]);
    const stuck = $derived(result.blocked && step >= result.steps.length);
    const finished = $derived(step >= result.input.length || stuck);
    const blockedSymbol = $derived(result.input[result.steps.length - 1]);

    $effect(() => {
        if (!running || !current) {
            onhighlight(null);
            return;
        }
        const transition = stuck ? null : current.transition;
        onhighlight({ states: new Set([current.state]), edges: new Set(transition ? [edgeKey(transition.from, transition.to)] : []) });
    });

    function start() {
        running = true;
        step = 0;
    }

    function stop() {
        running = false;
        step = 0;
    }
</script>

<section class="panel">
    <label class="field">
        <span>Eingabewort</span>
        <input
            bind:value={input}
            oninput={() => (running = false)}
            onkeydown={(event) => event.key === "Enter" && start()}
            placeholder="Wort eingeben, z. B. push 1€ push"
            spellcheck="false"
            autocomplete="off"
        />
    </label>

    {#if !hasInitial}
        <p class="note warn">Lege zuerst einen Startzustand fest (Rechtsklick auf einen Zustand).</p>
    {/if}
    {#if result.unknownSymbols.length > 0}
        <p class="note warn">Nicht im Eingabealphabet: {result.unknownSymbols.join(", ")}</p>
    {/if}

    <div class="controls">
        {#if running}
            <button class="button" onclick={() => (step = 0)} disabled={step === 0} aria-label="Zum Anfang" {@attach tooltip("Zum Anfang")}>⏮</button>
            <button class="button" onclick={() => step--} disabled={step === 0} aria-label="Schritt zurück" {@attach tooltip("Schritt zurück")}>◀</button>
            <button class="button primary" onclick={() => step++} disabled={finished} {@attach tooltip("Nächster Schritt")}>Schritt ▶</button>
            <button class="button" onclick={() => (step = result.steps.length - (result.blocked ? 0 : 1))} disabled={finished} aria-label="Bis zum Ende" {@attach tooltip("Bis zum Ende")}>⏭</button>
            <button class="button" onclick={stop} aria-label="Simulation beenden" {@attach tooltip("Simulation beenden")}>✕</button>
        {:else}
            <button class="button primary wide" onclick={start} disabled={!hasInitial}>Simulation starten</button>
        {/if}
    </div>

    {#if running && current}
        <div class="tapes">
            <span class="hint">Eingabe</span>
            <div class="tape" aria-label="Eingabeband">
                {#each result.input as symbol, i (i)}
                    <span class:read={i < reached} class:head={i === step && !stuck} class:stuck={stuck && i === result.steps.length - 1}>{symbol}</span>
                {:else}
                    <span class="head">λ</span>
                {/each}
                {#if result.input.length > 0}
                    <span class="end" class:head={step === result.input.length && !stuck}>&nbsp;</span>
                {/if}
            </div>
            <span class="hint">Ausgabe</span>
            {#if reached > 0}
                <div class="tape" aria-label="Ausgabeband">
                    {#each result.output.slice(0, reached) as symbol, i (i)}
                        <span class:head={i === reached - 1 && !stuck}>{symbol}</span>
                    {/each}
                </div>
            {:else}
                <p class="hint">Noch keine Ausgabe.</p>
            {/if}
        </div>

        <dl class="facts">
            <dt>Gelesen</dt>
            <dd>{reached} von {result.input.length} Symbolen</dd>
            <dt>Zustand</dt>
            <dd class="mono">{names.get(current.state) ?? "?"}</dd>
            {#if current.transition && !stuck}
                <dt>Letzter Schritt</dt>
                <dd class="mono">δ({names.get(current.transition.from)}, {current.transition.input}) = {names.get(current.transition.to)}, g = {current.transition.output}</dd>
            {/if}
        </dl>

        {#if stuck}
            <p class="verdict rejected">Abgebrochen – δ(<span class="mono">{names.get(current.state)}</span>, {blockedSymbol}) ist nicht definiert.</p>
        {:else if finished}
            <p class="verdict">Ausgabe: <span class="mono">{result.output.length > 0 ? formatOutput(result.output) : "λ"}</span></p>
        {/if}
    {:else if hasInitial}
        <p class="verdict" class:rejected={result.blocked}>
            „{input.trim() === "" ? "λ" : input}“ → <span class="mono">{result.output.length > 0 ? formatOutput(result.output) : "λ"}</span>{#if result.blocked}{" "}– abgebrochen beim {result.steps.length}. Symbol „{blockedSymbol}“{/if}
        </p>
    {/if}
</section>

<style>
    .controls {
        display: flex;
        gap: 6px;
    }

    .controls .primary {
        flex: 1;
    }

    .tapes {
        display: grid;
        gap: 6px;
    }

    .tape {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
        font-family: var(--mono);
    }

    .tape span {
        display: grid;
        place-items: center;
        min-width: 28px;
        height: 34px;
        padding: 0 6px;
        border: 1px solid var(--rule);
        border-radius: 6px;
        background: var(--surface);
    }

    .tape .read {
        color: var(--muted);
        background: var(--hover);
    }

    .tape .head {
        border-color: var(--accent);
        box-shadow: inset 0 -3px 0 var(--accent);
    }

    .tape .stuck {
        border-color: var(--danger);
        color: var(--danger);
        box-shadow: inset 0 -3px 0 var(--danger);
    }

    .tape .end {
        border-style: dashed;
    }
</style>
