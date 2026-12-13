<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts">
    import { onMount } from "svelte";
    import { addTrapState, minimizeDfa, removeLambdaTransitions, toDfa } from "../../lib/automata/fa/convert.ts";
    import type { FaTransition, FiniteAutomaton } from "../../lib/automata/fa/model.ts";
    import { FaEditor } from "../../lib/editor/fa-editor.svelte.ts";
    import type { Highlight } from "../../lib/editor/graph-editor.ts";
    import { FA_TYPE } from "../../lib/editor/machine-types.ts";
    import { loadAutosave } from "../../lib/io/autosave.ts";
    import { takeHandedOffAutomaton } from "../../lib/io/handoff.ts";
    import GraphWorkbench from "../editor/GraphWorkbench.svelte";
    import BatchPanel from "./BatchPanel.svelte";
    import PropertiesPanel from "./PropertiesPanel.svelte";
    import SimulationPanel from "./SimulationPanel.svelte";

    type Tab = "simulation" | "batch" | "properties";

    const editor = new FaEditor(loadAutosave(FA_TYPE.autosaveKey, FA_TYPE.fromJson) ?? FA_TYPE.create());

    let workbench: ReturnType<typeof GraphWorkbench<FaTransition, FiniteAutomaton, Tab>> | undefined = $state();
    let tab = $state<Tab>("simulation");
    let highlight = $state<Highlight | null>(null);

    $effect(() => {
        if (tab !== "simulation") {
            highlight = null;
        }
    });

    onMount(() => {
        // Loading as a regular change keeps the previous automaton reachable via undo.
        const handedOff = takeHandedOffAutomaton();
        if (handedOff) {
            workbench?.load(handedOff);
            workbench?.notify(`„${handedOff.title}“ übernommen.`);
        }
    });

    async function replaceWith(convert: (fa: FiniteAutomaton) => FiniteAutomaton, message: (before: number, after: number) => string) {
        try {
            const before = editor.machine.states.length;
            const result = convert(editor.snapshot());
            await workbench?.load(result);
            workbench?.notify(message(before, result.states.length));
        } catch (error) {
            workbench?.notify(error instanceof Error ? error.message : "Die Umwandlung ist fehlgeschlagen.");
        }
    }

    const convertToDfa = () => replaceWith(toDfa, (_, after) => `In einen DEA mit ${after} Zuständen umgewandelt.`);
    const minimize = () => replaceWith(minimizeDfa, (before, after) => `Minimal-DEA mit ${after} Zuständen erzeugt (vorher ${before}).`);
    const addTrap = () => replaceWith(addTrapState, () => "Fehlerzustand ergänzt.");
    const removeLambda = () => replaceWith(removeLambdaTransitions, () => "λ-Übergänge entfernt.");
</script>

<GraphWorkbench
    bind:this={workbench}
    type={FA_TYPE}
    {editor}
    tabs={[
        { id: "simulation", label: "Simulation" },
        { id: "batch", label: "Mehrfachtest" },
        { id: "properties", label: "Eigenschaften" },
    ]}
    bind:tab
    {highlight}
>
    {#snippet sidebar()}
        {#if tab === "simulation"}
            <SimulationPanel fa={editor.machine} onhighlight={(value) => (highlight = value)} onaddtrap={addTrap}/>
        {:else if tab === "batch"}
            <BatchPanel fa={editor.machine}/>
        {:else}
            <PropertiesPanel fa={editor.machine} onconvert={convertToDfa} onminimize={minimize} onaddtrap={addTrap} onremovelambda={removeLambda}/>
        {/if}
    {/snippet}
</GraphWorkbench>
