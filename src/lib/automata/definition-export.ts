// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import { type DefinitionCell, type DefinitionSet, type DefinitionTable, formatCell, type FormalDefinition, rowLabel, tablesCaption } from "./definition.ts";
import { formatSet, LAMBDA } from "./machine.ts";

// Greek letters of the tuple and table headers; LaTeX needs them as commands.
const LATEX_LETTERS: Record<string, string> = { Σ: "\\Sigma", δ: "\\delta", [LAMBDA]: "\\lambda" };

/** Renders the definition as plain Unicode text with aligned tables. */
export function definitionToText(definition: FormalDefinition): string {
    const lines: string[] = [];
    if (definition.title.trim()) {
        lines.push(definition.title.trim(), "");
    }
    lines.push(tupleLine(definition), "");
    lines.push(`${setsLine(definition)}    ${tablesCaption(definition)}`, "");
    for (const table of definition.tables) {
        const header = [table.name, ...table.columns];
        const body = table.rows.map((row) => [rowLabel(row), ...row.cells.map(formatCell)]);
        const widths = header.map((_, column) => Math.max(...[header, ...body].map((line) => [...line[column]].length)));
        const pad = (line: string[]) => line.map((cell, column) => cell + " ".repeat(widths[column] - [...cell].length)).join(" │ ").trimEnd();
        lines.push(pad(header));
        lines.push(widths.map((width) => "─".repeat(width)).join("─┼─"));
        lines.push(...body.map(pad), "");
    }
    lines.push(definition.legend);
    return lines.join("\n");
}

/** Renders the definition as GitHub flavored Markdown. */
export function definitionToMarkdown(definition: FormalDefinition): string {
    const escape = (text: string) => text.replace(/([\\|*_`[\]])/g, "\\$1");
    const lines: string[] = [];
    if (definition.title.trim()) {
        lines.push(`**${escape(definition.title.trim())}**`, "");
    }
    lines.push(escape(tupleLine(definition)), "");
    lines.push(`${escape(setsLine(definition))}    ${escape(tablesCaption(definition))}:`, "");
    for (const table of definition.tables) {
        lines.push(`| ${escape(table.name)} | ${table.columns.map(escape).join(" | ")} |`);
        lines.push(`|${" --- |".repeat(table.columns.length + 1)}`);
        for (const row of table.rows) {
            lines.push(`| ${escape(rowLabel(row).trim())} | ${row.cells.map((cell) => escape(formatCell(cell))).join(" | ")} |`);
        }
        lines.push("");
    }
    lines.push(escape(definition.legend));
    return lines.join("\n");
}

/** Renders the definition as a LaTeX fragment that compiles without extra packages. */
export function definitionToLatex(definition: FormalDefinition): string {
    const lines: string[] = [];
    if (definition.title.trim()) {
        lines.push(`\\textbf{${latexText(definition.title.trim())}}`, "");
    }
    const initial = definition.initial ? latexState(definition.initial) : "q_0";
    const tuple = [...definition.tuple.before.map(latexLetter), initial, ...definition.tuple.after.map(latexLetter)];
    lines.push(`$${latexText(definition.name)} = (${tuple.join(", ")})$`, "");
    const sets = definition.sets.map((set) => `$${latexLetter(set.name)} = ${latexSet(set)}$`);
    lines.push([...sets, tablesCaption(definition, (name) => `$${latexLetter(name)}$`)].join(" \\quad "));
    for (const table of definition.tables) {
        lines.push("", ...latexTable(table));
    }
    return lines.join("\n");
}

function latexTable(table: DefinitionTable): string[] {
    const lines = [`\\begin{tabular}{r|${"c".repeat(table.columns.length)}}`];
    lines.push(`$${latexLetter(table.name)}$ & ${table.columns.map((symbol) => `$${latexSymbol(symbol)}$`).join(" & ")} \\\\ \\hline`);
    for (const row of table.rows) {
        const marker = `${row.initial ? "\\rightarrow " : ""}${row.final ? "{*}" : ""}`;
        lines.push(`$${marker}${latexState(row.state)}$ & ${row.cells.map((cell) => `$${latexCell(cell)}$`).join(" & ")} \\\\`);
    }
    lines.push("\\end{tabular}");
    return lines;
}

function tupleLine(definition: FormalDefinition): string {
    return `${definition.name} = (${[...definition.tuple.before, definition.initial ?? "q0", ...definition.tuple.after].join(", ")})`;
}

function setsLine(definition: FormalDefinition): string {
    return definition.sets.map((set) => `${set.name} = ${formatSet(set.items)}`).join("    ");
}

function latexCell(cell: DefinitionCell): string {
    switch (cell.kind) {
        case "state":
            return latexState(cell.name);
        case "set":
            return latexItems(cell.names, latexState);
        case "symbol":
            return latexSymbol(cell.symbol);
        case "none":
            return "-";
    }
}

function latexSet(set: DefinitionSet): string {
    return latexItems(set.items, set.states ? latexState : latexSymbol);
}

function latexItems(items: readonly string[], format: (item: string) => string): string {
    return items.length === 0 ? "\\emptyset" : `\\{${items.map(format).join(", ")}\\}`;
}

function latexLetter(letter: string): string {
    return LATEX_LETTERS[letter] ?? latexText(letter);
}

function latexText(text: string): string {
    const replacements: Record<string, string> = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
    return text.replace(/[\\{}$&#^_%~]/g, (char) => replacements[char] ?? `\\${char}`);
}

function latexState(name: string): string {
    const match = /^([A-Za-z]+)(\d+)$/.exec(name);
    if (match) {
        return `${match[1]}_{${match[2]}}`;
    }
    return /^[A-Za-z]$/.test(name) ? name : `\\text{${latexText(name)}}`;
}

function latexSymbol(symbol: string): string {
    if (symbol === LAMBDA) {
        return "\\lambda";
    }
    return /^[A-Za-z0-9]$/.test(symbol) ? symbol : `\\text{${latexText(symbol)}}`;
}
