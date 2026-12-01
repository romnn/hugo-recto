# 2. Carbon Light and Carbonfox for code

**Status:** accepted; its dark code background superseded by [ADR 7](0007-a-raised-dark-code-background.md) · **Date:** 2026-11-29

## Context

Code blocks are highlighted by illumine, and their colors come from a stylesheet that `illumine css <light> <dark>` writes for one light and one dark palette.
Carbonfox was the clear choice for the dark theme.
Every existing light palette fell short on the same pages: One Light, Dayfox, Catppuccin Latte, GitHub Light and Rosé Pine Dawn all looked washed out, leaned heavily on orange, or both, and none matched Carbonfox's character.

## Decision

- Code uses Carbon Light in the light theme and Carbonfox in the dark theme: `assets/recto/code.css` is `illumine css carbon-light carbonfox`.
- Carbon Light is illumine's palette for this pairing: Carbonfox's roles in the darker grades of IBM Carbon's own colors, on Carbon's `#f4f4f4` background, so both themes share the same hues.

Under `hugo server`, the development panel also offers the other pairs, from `assets/recto/dev/code-themes.css`; built sites never include them.

## Consequences

- A site that wants other colors replaces `code.css` with the output of `illumine css` for its own pair.
- The stylesheet carries both palettes' licenses in a `/*!` comment, which Hugo's minifier keeps.

## References

- `assets/recto/code.css` and `assets/recto/dev/code-themes.css`.
- `layouts/_partials/recto/dev-picker.html`: the development panel.
- illumine's `carbon-light` and `carbonfox` palettes: https://github.com/romnn/illumine.
