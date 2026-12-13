// This project is licensed under the MIT License.
// See the LICENSE file in the project root for details.
//
// Copyright (c) 2026-2027 Florian Reuth <git@florianreuth.de>

import type { FiniteAutomaton } from "../automata/fa/model.ts";
import { withBase } from "../paths.ts";
import { faFromJson, faToJson } from "./document.ts";

const HANDOFF_KEY = "automata:fa:handoff";
const FA_EDITOR_PATH = "/endlicher-automat";

/** Opens an automaton in the FA editor page in this tab; false, without navigating, if session storage is unavailable. */
export function handOffAutomaton(fa: FiniteAutomaton): boolean {
    try {
        sessionStorage.setItem(HANDOFF_KEY, faToJson(fa));
    } catch {
        return false;
    }
    window.location.href = withBase(FA_EDITOR_PATH);
    return true;
}

/** Takes the handed-off automaton exactly once; null if there is none. */
export function takeHandedOffAutomaton(): FiniteAutomaton | null {
    try {
        const json = sessionStorage.getItem(HANDOFF_KEY);
        sessionStorage.removeItem(HANDOFF_KEY);
        return json ? faFromJson(json) : null;
    } catch {
        return null;
    }
}
