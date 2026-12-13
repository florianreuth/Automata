// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { Edge, Machine } from "../automata/machine.ts";
import { escapeMarkup } from "../markup.ts";
import { type EdgeGroup, EdgeRouter } from "./edges.ts";
import { EDGE_LABEL_SIZE, graphBounds, initialArrowPath, LABEL_BASELINE, type MeasureText, NAME_BASELINE, STATE_RADIUS } from "./geometry.ts";

const INK = "#1a1b2e";
const MUTED = "#5f6178";
const PAPER = "#ffffff";
const FONT = "Geist, Inter, Helvetica, Arial, sans-serif";
// Must differ from the canvas markers: inlined into the page, url(#…) would resolve to the themed canvas marker.
const MARKER_ID = "export-arrow";

/** Renders a state graph as a standalone, print friendly SVG document with fixed light colors. */
export function renderMachineSvg<T extends Edge>(machine: Machine<T>, edgeLabel: (group: EdgeGroup<T>) => string, measure: MeasureText): string {
    const router = new EdgeRouter(machine.states, machine.transitions);
    const box = graphBounds(machine.states, router.loops, router.labels(edgeLabel, (text) => measure(text, `${EDGE_LABEL_SIZE}px ${FONT}`)));
    const parts: string[] = [];

    parts.push(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" width="${Math.round(box.width)}" height="${Math.round(box.height)}" font-family="${FONT}">`,
        `<defs><marker id="${MARKER_ID}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${INK}"/></marker></defs>`,
        `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${PAPER}"/>`,
    );
    for (const group of router.groups) {
        const shape = router.shape(group.from, group.to);
        if (!shape) {
            continue;
        }
        parts.push(
            `<path d="${shape.path}" fill="none" stroke="${INK}" stroke-width="1.6" marker-end="url(#${MARKER_ID})"/>`,
            `<text x="${shape.labelX}" y="${shape.labelY}" text-anchor="${shape.labelAnchor}" font-size="${EDGE_LABEL_SIZE}" fill="${INK}" stroke="${PAPER}" stroke-width="5" paint-order="stroke">${escapeMarkup(edgeLabel(group))}</text>`,
        );
    }
    for (const state of machine.states) {
        if (state.initial) {
            parts.push(`<path d="${initialArrowPath(state)}" stroke="${INK}" stroke-width="1.6" marker-end="url(#${MARKER_ID})"/>`);
        }
        parts.push(`<circle cx="${state.x}" cy="${state.y}" r="${STATE_RADIUS}" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>`);
        if (state.final) {
            parts.push(`<circle cx="${state.x}" cy="${state.y}" r="${STATE_RADIUS - 5}" fill="none" stroke="${INK}" stroke-width="1.4"/>`);
        }
        parts.push(`<text x="${state.x}" y="${state.y + NAME_BASELINE}" text-anchor="middle" font-size="15" fill="${INK}">${escapeMarkup(state.name)}</text>`);
        if (state.label) {
            parts.push(`<text x="${state.x}" y="${state.y + LABEL_BASELINE}" text-anchor="middle" font-size="12" fill="${MUTED}">${escapeMarkup(state.label)}</text>`);
        }
    }
    parts.push("</svg>");
    return parts.join("\n");
}
