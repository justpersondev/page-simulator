/**
 * Highlighting for PageScript. Keywords, numbers, and # comments.
 * The editor does not execute text. The parser does that.
 */

import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const pageScriptLanguage = StreamLanguage.define({
  tokenTable: {
    comment: tags.comment,
    keyword: tags.keyword,
    number: tags.number,
    algorithm: tags.typeName,
  },
  token(stream) {
    if (stream.eatSpace()) return null;

    if (stream.peek() === "#") {
      stream.skipToEnd();
      return "comment";
    }

    if (stream.match(/^(frames|pages|use|compare)\b/)) return "keyword";
    if (stream.match(/^(FIFO|LRU|OPTIMAL)\b/i)) return "algorithm";
    if (stream.match(/^\d+/)) return "number";

    stream.next();
    return null;
  },
});

const pageScriptHighlight = HighlightStyle.define([
  { tag: tags.comment, color: "#78716c", fontStyle: "italic" },
  { tag: tags.keyword, color: "#1d4ed8", fontWeight: "700" },
  { tag: tags.number, color: "#9a3412", fontWeight: "600" },
  { tag: tags.typeName, color: "#14532d", fontWeight: "700" },
]);

export const pageScriptSyntax = [
  pageScriptLanguage,
  syntaxHighlighting(pageScriptHighlight),
  EditorView.lineWrapping,
];
