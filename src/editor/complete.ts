/**
 * Completions for PageScript. The parser still rejects a bad script.
 * This only offers the words the language already allows.
 */

import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";

const COMMANDS: readonly Completion[] = [
  { label: "frames", type: "keyword", detail: "1 to 10 frames" },
  { label: "pages", type: "keyword", detail: "the reference string" },
  { label: "use", type: "keyword", detail: "one algorithm" },
  { label: "compare", type: "keyword", detail: "two or more algorithms" },
];

const ALGORITHMS = ["FIFO", "LRU", "OPTIMAL"] as const;

export function suggestPageScript(beforeCursor: string): { from: number; options: readonly Completion[] } | null {
  const comment = beforeCursor.indexOf("#");
  const code = comment === -1 ? beforeCursor : beforeCursor.slice(0, comment);
  if (comment !== -1 && code.trim() === "") return null;

  const useMatch = /(?:^|\s)use\s+([A-Za-z]*)$/i.exec(code);
  if (useMatch) {
    return {
      from: code.length - useMatch[1].length,
      options: ALGORITHMS.map((label) => ({ label, type: "type" })),
    };
  }

  const compareMatch = /(?:^|\s)compare\s+([A-Za-z ]*)$/i.exec(code);
  if (compareMatch) {
    const typed = compareMatch[1];
    const words = typed.split(/\s+/);
    const partial = words[words.length - 1] ?? "";
    const used = new Set(words.slice(0, -1).map((word) => word.toUpperCase()));
    return {
      from: code.length - partial.length,
      options: ALGORITHMS.filter((name) => !used.has(name)).map((label) => ({ label, type: "type" })),
    };
  }

  const commandMatch = /^\s*([A-Za-z]*)$/.exec(code);
  if (commandMatch) {
    return {
      from: code.length - commandMatch[1].length,
      options: COMMANDS,
    };
  }

  return null;
}

export function pageScriptCompletion(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const before = line.text.slice(0, context.pos - line.from);
  const suggestion = suggestPageScript(before);
  if (!suggestion || suggestion.options.length === 0) return null;
  return {
    from: line.from + suggestion.from,
    options: [...suggestion.options],
    validFor: /^[A-Za-z]*$/,
  };
}

export const pageScriptAutocomplete = autocompletion({
  override: [pageScriptCompletion],
  activateOnTyping: true,
  maxRenderedOptions: 8,
});
