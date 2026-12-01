# 6. Shell sessions and commands wrap like a terminal

**Status:** accepted · **Date:** 2026-12-01

## Context

Code blocks never wrapped: every row is one line of the source, so the marks the render hook draws a line height apart, `hl_lines`, `ins` and `del`, stay on their lines, and the gutter's line numbers sit beside them.
In a `console` block that hid what mattered: a long output line, such as bumpversion's recovery hint after an error or its `WARN` line, scrolled out of sight at desktop width, and on a 390px phone almost every output line did.
A terminal wraps a long line at its width, so wrapping is the faithful rendering of a session, while wrapping source code breaks it mid-expression.

## Decision

- A `console` block, and a command row ([ADR 5](0005-one-line-shell-blocks-as-command-rows.md)), wraps a line too long for it, anywhere if it must, as a terminal does.
- Each wrapped line's further rows hang four characters in, two past a command after its `$ ` prompt (`text-indent: 4ch hanging each-line`), so they read as the rest of that line rather than as a line of their own, and the next `$` stands out at the edge.
- A block that marks lines or has a gutter of line numbers or change signs does not wrap: its marks and numbers are drawn a line height apart and would drift off their lines.
- Every other code block keeps its lines unwrapped and scrolls sideways.

## Consequences

- A session reads in full at any width, without sideways scrolling.
- An author who marks lines in a session gives up wrapping for that block; the marks stay exact.
- A collapsed session shows its first rows, which may be fewer source lines than `collapse` names once lines wrap.

## References

- `assets/recto/recto.css`: the rule after `.code .code__body`.
- `layouts/_markup/render-codeblock.html`: `code--marked` and `code--gutter`.
