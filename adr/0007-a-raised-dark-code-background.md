# 7. A raised dark code background

**Status:** accepted · **Date:** 2026-12-01 · supersedes the dark code background of
[ADR 2](0002-carbon-light-and-carbonfox-for-code.md)

## Context

In the light theme a code block's `#f4f4f4` stands off the white page at 1.10:1, so a block reads
as a surface of its own.
In the dark theme Carbonfox's `#161616` sat on the `#17191d` page at 1.03:1, a little darker and
neutral against the page's blue-gray, so only the block's 1px border marked it.
Inline code in the dark theme already sits a step above the page, on `#22262d` at 1.16:1.

## Decision

- Dark code blocks use `#1f2228`: the page's blue-gray, raised to 1.10:1 against the page, the
  contrast the light theme has.
- The light theme keeps Carbon Light's `#f4f4f4`.
- `assets/recto/code.css` sets it in a block after illumine's output, as it does the terminal
  colors of [ADR 4](0004-ayu-light-and-github-dark-high-contrast-for-terminals.md).

`#22262d`, the tone of inline code, was the brighter alternative at 1.16:1; it costs the code's
colors more contrast, and a block as bright as inline code reads heavier than the light theme's.

## Consequences

- Carbonfox's colors keep most of their contrast: its text is 14.5:1 instead of 16.4:1, its
  comments 3.2:1 instead of 3.6:1, and the faint color of prompts and line numbers 3.8:1 instead of
  4.3:1.
- A site that writes its own `code.css` sets its own background, as before.

## References

- `assets/recto/code.css`: the block after illumine's output.
- `assets/recto/recto.css`: `--body-background` and `--gray-100`.
