<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts" module>
    /** Styles for printing the sheet's markup on its own, see printHtml. */
    export const PRINT_CSS = `
        body { font: 12pt/1.5 Georgia, "Times New Roman", serif; color: #000; margin: 2cm; }
        p { margin: 0 0 0.8em; }
        .doc-title { font-weight: bold; }
        .sets { display: flex; flex-wrap: wrap; gap: 0.4em 2.5em; }
        table { border-collapse: collapse; margin: 0.6em 0 1em; }
        th, td { padding: 0.25em 0.9em; text-align: center; }
        thead th { border-bottom: 1px solid #000; }
        tbody th { border-right: 1px solid #000; text-align: left; }
        .signature, .legend { font-size: 10pt; color: #444; }
        figure { margin: 0.5em 0; }
        figure svg { max-width: 100%; height: auto; }
    `;
</script>

<script lang="ts">
    import type { DefinitionCell, DefinitionSet, FormalDefinition } from "../../lib/automata/definition.ts";
    import { formatCell, tablesCaption } from "../../lib/automata/definition.ts";
    import { formatSet } from "../../lib/automata/machine.ts";

    interface Props {
        definition: FormalDefinition;
        showTables: boolean;
        /** Standalone SVG of the diagram, shown if set. */
        svg: string | null;
    }

    let { definition, showTables, svg }: Props = $props();

    let sheet: HTMLElement | undefined = $state();

    /** Markup of the rendered sheet, for printing it outside the app. */
    export function html(): string {
        return sheet?.innerHTML ?? "";
    }
</script>

{#snippet stateName(value: string)}
    {@const match = /^([A-Za-z]+)(\d+)$/.exec(value)}
    {#if match}{match[1]}<sub>{match[2]}</sub>{:else}{value}{/if}
{/snippet}

{#snippet stateSet(values: readonly string[])}
    {#if values.length === 0}∅{:else}{"{"}{#each values as value, i (value)}{i > 0 ? ", " : ""}{@render stateName(value)}{/each}{"}"}{/if}
{/snippet}

{#snippet setValue(set: DefinitionSet)}
    {#if set.states}{@render stateSet(set.items)}{:else}{formatSet(set.items)}{/if}
{/snippet}

{#snippet cellValue(cell: DefinitionCell)}
    {#if cell.kind === "state"}{@render stateName(cell.name)}{:else if cell.kind === "set"}{@render stateSet(cell.names)}{:else}{formatCell(cell)}{/if}
{/snippet}

<article class="document" bind:this={sheet}>
    {#if definition.title.trim()}
        <p class="doc-title">{definition.title}</p>
    {/if}
    <p>
        {definition.name} = ({definition.tuple.before.join(", ")}, {#if definition.initial}{@render stateName(definition.initial)}{:else}q<sub>0</sub>{/if}{#each definition.tuple.after as component (component)}, {component}{/each})
    </p>
    <p class="sets">
        {#each definition.sets as set (set.name)}
            <span>{set.name} = {@render setValue(set)}</span>
        {/each}
        <span>{tablesCaption(definition)}{showTables && svg ? " Tabelle und Graph" : ""}</span>
    </p>

    {#if showTables && definition.tables[0]?.rows.length}
        {#each definition.tables as table (table.name)}
            <table>
                <thead>
                    <tr>
                        <th scope="col">{table.name}</th>
                        {#each table.columns as symbol (symbol)}
                            <th scope="col">{symbol}</th>
                        {/each}
                    </tr>
                </thead>
                <tbody>
                    {#each table.rows as row (row.state)}
                        <tr>
                            <th scope="row">{row.initial ? "→ " : ""}{row.final ? "*" : ""}{@render stateName(row.state)}</th>
                            {#each row.cells as cell, i (i)}
                                <td>{@render cellValue(cell)}</td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        {/each}
        <p class="legend">{definition.legend}</p>
    {/if}

    {#if svg}
        <figure>{@html svg}</figure>
    {/if}

    <p class="signature">{definition.tables.map((table) => table.signature).join(", ")}</p>
</article>

<style>
    .document {
        margin-top: 16px;
        padding: 28px 32px;
        border: 1px solid var(--rule);
        border-radius: 12px;
        background: #fff;
        color: #1a1b2e;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 1.0625rem;
        line-height: 1.5;
        overflow-x: auto;
    }

    .document p + p {
        margin-top: 0.8em;
    }

    .doc-title {
        font-weight: 700;
    }

    .sets {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4em 2.5em;
    }

    table {
        margin: 0.8em 0 0.4em;
        border-collapse: collapse;
    }

    th,
    td {
        padding: 0.25em 0.9em;
        font-weight: normal;
        text-align: center;
        white-space: nowrap;
    }

    thead th {
        border-bottom: 1px solid currentColor;
    }

    tbody th {
        border-right: 1px solid currentColor;
        text-align: left;
    }

    .legend,
    .signature {
        color: #5f6178;
        font-size: 0.875rem;
    }

    figure {
        margin-top: 0.8em;
    }

    figure :global(svg) {
        max-width: 100%;
        height: auto;
    }

    @media (max-width: 600px) {
        .document {
            padding: 20px 16px;
        }
    }
</style>
