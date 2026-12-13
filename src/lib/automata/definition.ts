// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { formatSet } from "./machine.ts";

/** One table cell: a single state, a set of states, an output symbol, or undefined (shown as "–"). */
export type DefinitionCell = { kind: "state"; name: string } | { kind: "set"; names: string[] } | { kind: "symbol"; symbol: string } | { kind: "none" };

export interface DefinitionRow {
    state: string;
    initial: boolean;
    final: boolean;
    cells: DefinitionCell[];
}

/** A function of the machine such as δ or g, tabulated over states and input symbols. */
export interface DefinitionTable {
    name: string;
    /** E.g. "δ: Q × Σ → Q". */
    signature: string;
    /** Column symbols as displayed, λ included. */
    columns: string[];
    rows: DefinitionRow[];
}

export interface DefinitionSet {
    name: string;
    items: string[];
    /** True if the items are state names, which are typeset with subscripts. */
    states: boolean;
}

/** A machine's formal definition in a renderer independent form, e.g. A = (Q, Σ, δ, q0, F). */
export interface FormalDefinition {
    name: string;
    title: string;
    /** Tuple components before and after the initial state. */
    tuple: { before: string[]; after: string[] };
    initial: string | null;
    sets: DefinitionSet[];
    tables: DefinitionTable[];
    /** Explanation of the row markers, e.g. "→ Startzustand, * Endzustand". */
    legend: string;
}

export function formatCell(cell: DefinitionCell): string {
    switch (cell.kind) {
        case "state":
            return cell.name;
        case "set":
            return formatSet(cell.names);
        case "symbol":
            return cell.symbol;
        case "none":
            return "–";
    }
}

/** The row markers followed by the state name, e.g. "→*q0", with a space for each absent marker so names align. */
export function rowLabel(row: DefinitionRow): string {
    return `${row.initial ? "→" : " "}${row.final ? "*" : " "}${row.state}`;
}

/** Sentence introducing the tables, e.g. "δ und g sind dargestellt durch"; format typesets each function name. */
export function tablesCaption(definition: FormalDefinition, format = (name: string) => name): string {
    const names = definition.tables.map((table) => format(table.name));
    return `${names.join(" und ")} ${names.length > 1 ? "sind" : "ist"} dargestellt durch`;
}
