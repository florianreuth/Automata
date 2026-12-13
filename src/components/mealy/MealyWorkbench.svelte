<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts">
    import type { Highlight } from "../../lib/editor/graph-editor.ts";
    import { MEALY_TYPE } from "../../lib/editor/machine-types.ts";
    import { MealyEditor } from "../../lib/editor/mealy-editor.svelte.ts";
    import { loadAutosave } from "../../lib/io/autosave.ts";
    import GraphWorkbench from "../editor/GraphWorkbench.svelte";
    import BatchPanel from "./BatchPanel.svelte";
    import PropertiesPanel from "./PropertiesPanel.svelte";
    import SimulationPanel from "./SimulationPanel.svelte";

    type Tab = "simulation" | "batch" | "properties";

    const editor = new MealyEditor(loadAutosave(MEALY_TYPE.autosaveKey, MEALY_TYPE.fromJson) ?? MEALY_TYPE.create());

    let tab = $state<Tab>("simulation");
    let highlight = $state<Highlight | null>(null);

    $effect(() => {
        if (tab !== "simulation") {
            highlight = null;
        }
    });
</script>

<GraphWorkbench
    type={MEALY_TYPE}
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
            <SimulationPanel machine={editor.machine} onhighlight={(value) => (highlight = value)}/>
        {:else if tab === "batch"}
            <BatchPanel machine={editor.machine}/>
        {:else}
            <PropertiesPanel machine={editor.machine}/>
        {/if}
    {/snippet}
</GraphWorkbench>
