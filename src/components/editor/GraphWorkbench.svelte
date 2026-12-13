<!--
  This project is licensed under the MIT License.
  See the LICENSE file in the project root for details.

  Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>
-->

<script lang="ts" generics="T extends Edge, M extends Machine<T>, K extends string">
    import { type Snippet, tick } from "svelte";
    import type { Edge, Machine } from "../../lib/automata/machine.ts";
    import type { Highlight, Tool } from "../../lib/editor/graph-editor.ts";
    import type { MachineEditor } from "../../lib/editor/machine-editor.svelte.ts";
    import type { MachineType } from "../../lib/editor/machine-types.ts";
    import { type Command, commandFor } from "../../lib/editor/shortcuts.ts";
    import { toolDefinition } from "../../lib/editor/tools.ts";
    import { renderMachineSvg } from "../../lib/graph/svg.ts";
    import { storeAutosave } from "../../lib/io/autosave.ts";
    import { downloadDocument, pickTextFile, svgToPng } from "../../lib/io/files.ts";
    import { AUTOMATON_FILE_TYPES } from "../../lib/io/import.ts";
    import { measureText } from "../../lib/ui/measure.ts";
    import { Toast } from "../../lib/ui/toast.svelte.ts";
    import { tooltip } from "../../lib/ui/tooltip.ts";
    import AppHeader from "../ui/AppHeader.svelte";
    import Dropdown, { type DropdownItem } from "../ui/Dropdown.svelte";
    import Tabs from "../ui/Tabs.svelte";
    import ToastMessage from "../ui/ToastMessage.svelte";
    import DefinitionDialog from "./DefinitionDialog.svelte";
    import GraphCanvas from "./GraphCanvas.svelte";
    import ToolRail from "./ToolRail.svelte";

    interface Props {
        type: MachineType<M>;
        editor: MachineEditor<T, M>;
        /** Sidebar tabs; the content of the selected one is rendered by sidebar. */
        tabs: { id: K; label: string }[];
        tab: K;
        /** States and edge keys highlighted by a running simulation. */
        highlight?: Highlight | null;
        sidebar: Snippet;
    }

    let { type, editor, tabs, tab = $bindable(), highlight = null, sidebar }: Props = $props();

    const toast = new Toast();

    let canvas: ReturnType<typeof GraphCanvas<T>> | undefined = $state();
    let definitionDialog: ReturnType<typeof DefinitionDialog<T, M>> | undefined = $state();

    const fileItems: DropdownItem[] = [
        { label: "Neu", description: "Leere Arbeitsfläche", action: () => load(type.create()) },
        { label: "Öffnen …", description: "Automata-JSON oder JFLAP (.jff)", shortcut: "Strg+O", action: openFile },
        "separator",
        { label: "Speichern", description: "Als Automata-JSON herunterladen", shortcut: "Strg+S", action: saveJson },
        { label: "Als JFLAP-Datei exportieren", description: "Kompatibel mit JFLAP 7 (.jff)", action: exportJff },
        "separator",
        { label: "Diagramm als SVG", action: () => downloadDocument(editor.machine.title, "svg", diagramSvg()) },
        { label: "Diagramm als PNG", action: exportPng },
    ];

    const exampleItems: DropdownItem[] = $derived(
        type.examples.map((example) => ({
            label: example.title,
            description: example.description,
            action: () => load(example.create()),
        })),
    );

    const commands: Record<Exclude<Command, { tool: Tool }>, () => void> = {
        undo: () => editor.undo(),
        redo: () => editor.redo(),
        save: saveJson,
        open: openFile,
        delete: () => editor.deleteSelection(),
        rename: () => canvas?.renameSelected(),
        cancel: () => {
            editor.selection = null;
            editor.tool = "select";
        },
        fit: () => canvas?.fit(),
        arrange: () => canvas?.arrange(),
    };

    $effect(() => storeAutosave(type.autosaveKey, type.toJson(editor.snapshot())));

    /** Replaces the machine as one undoable step and fits the view to it. */
    export async function load(machine: M): Promise<void> {
        editor.replace(machine);
        await tick();
        canvas?.fit();
    }

    /** Shows a short message at the bottom of the screen. */
    export function notify(message: string): void {
        toast.show(message);
    }

    async function openFile() {
        try {
            const file = await pickTextFile(AUTOMATON_FILE_TYPES);
            if (!file) {
                return;
            }
            await load(type.fromFile(file.name, file.text));
            toast.show(`„${file.name}“ geöffnet.`);
        } catch (error) {
            toast.show(error instanceof Error ? error.message : "Die Datei konnte nicht geöffnet werden.");
        }
    }

    function saveJson() {
        downloadDocument(editor.machine.title, "json", type.toJson(editor.snapshot()));
    }

    function exportJff() {
        downloadDocument(editor.machine.title, "jff", type.toJff(editor.snapshot()));
    }

    function diagramSvg() {
        return renderMachineSvg(editor.machine, (group) => editor.edgeLabel(group), measureText);
    }

    async function exportPng() {
        try {
            downloadDocument(editor.machine.title, "png", await svgToPng(diagramSvg()));
        } catch {
            toast.show("Der PNG-Export ist fehlgeschlagen.");
        }
    }

    function onKeyDown(event: KeyboardEvent) {
        // Typing in fields and dialogs must not trigger editor shortcuts.
        if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable], dialog[open]")) {
            return;
        }
        const command = commandFor(event);
        if (command === null) {
            return;
        }
        if (typeof command === "object") {
            editor.tool = command.tool;
        } else {
            commands[command]();
        }
        event.preventDefault();
    }
</script>

<svelte:window onkeydown={onKeyDown}/>

<div class="workbench">
    <AppHeader module={type.module}>
        <input
            class="title"
            value={editor.machine.title}
            oninput={(event) => editor.setTitle(event.currentTarget.value)}
            aria-label="Titel des Automaten"
            spellcheck="false"
        />
        <nav class="actions" aria-label="Aktionen">
            <Dropdown label="Datei" items={fileItems}/>
            <Dropdown label="Beispiele" items={exampleItems}/>
            <span class="divider"></span>
            <button class="icon-button" onclick={() => editor.undo()} disabled={!editor.canUndo} aria-label="Rückgängig" {@attach tooltip("Rückgängig (Strg+Z)")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>
            </button>
            <button class="icon-button" onclick={() => editor.redo()} disabled={!editor.canRedo} aria-label="Wiederholen" {@attach tooltip("Wiederholen (Strg+Y)")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12h3"/></svg>
            </button>
            <button class="button primary" onclick={() => definitionDialog?.open()}>Formale Definition</button>
        </nav>
    </AppHeader>

    <main class="stage">
        <ToolRail
            bind:tool={editor.tool}
            canArrange={editor.machine.states.length > 0}
            onzoom={(factor) => canvas?.zoom(factor)}
            onfit={() => canvas?.fit()}
            onarrange={() => canvas?.arrange()}
        />

        <div class="canvas-area">
            <GraphCanvas bind:this={canvas} {editor} activeStates={highlight?.states} activeEdges={highlight?.edges}/>
            <p class="hint">{toolDefinition(editor.tool).hint}</p>
        </div>

        <aside class="sidebar">
            <Tabs label="Werkzeuge für den Automaten" {tabs} bind:value={tab}/>
            <div class="tab-body" role="tabpanel">
                {@render sidebar()}
            </div>
        </aside>
    </main>
</div>

<DefinitionDialog bind:this={definitionDialog} {editor} define={type.define} defaultName={type.definitionName} onnotify={notify}/>
<ToastMessage {toast}/>

<style>
    .workbench {
        display: grid;
        grid-template-rows: auto 1fr;
        height: 100dvh;
    }

    .title {
        flex: 1;
        min-width: 8rem;
        padding: 6px 8px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: none;
        color: var(--ink);
        font: inherit;
        font-weight: 550;
        text-overflow: ellipsis;
    }

    .title:hover {
        border-color: var(--rule);
    }

    .title:focus {
        border-color: var(--accent);
        outline: none;
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .divider {
        width: 1px;
        height: 24px;
        margin: 0 4px;
        background: var(--rule);
    }

    .stage {
        display: grid;
        grid-template-columns: auto 1fr 360px;
        min-height: 0;
    }

    .canvas-area {
        position: relative;
        min-width: 0;
        min-height: 0;
    }

    .hint {
        position: absolute;
        left: 16px;
        right: 16px;
        bottom: 12px;
        text-align: center;
        pointer-events: none;
    }

    .sidebar {
        display: flex;
        flex-direction: column;
        min-height: 0;
        border-left: 1px solid var(--rule);
        background: var(--surface);
    }

    .tab-body {
        flex: 1;
        overflow-y: auto;
    }

    @media (max-width: 960px) {
        .workbench {
            height: auto;
            min-height: 100dvh;
        }

        .title {
            order: 3;
            flex-basis: 100%;
        }

        .actions {
            margin-left: auto;
        }

        .stage {
            grid-template-columns: 1fr;
        }

        .canvas-area {
            height: 62dvh;
        }

        .hint {
            display: none;
        }

        .sidebar {
            border-left: 0;
            border-top: 1px solid var(--rule);
        }
    }

    @media (max-width: 520px) {
        .actions .divider,
        .actions .icon-button {
            display: none;
        }
    }
</style>
