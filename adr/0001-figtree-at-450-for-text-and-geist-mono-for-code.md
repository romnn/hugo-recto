# 1. Figtree at weight 450 for text and Geist Mono for code, in a measured column

**Status:** accepted · **Date:** 2026-11-29

## Context

Recto's pages are long technical documentation: dense paragraphs full of identifiers, version numbers and flags, next to code blocks.
The first text face, Geist, read as tiring in dense paragraphs, and so did every other face tried at the browser's defaults.
Measuring the page showed the main cause was layout, not the face: lines ran to about 103 characters, past which the eye loses its way back to the next line.
At weight 400 most faces were also too thin for long reading, and the menu and table of contents, set smaller and muted, looked thinner still.

The text faces were compared on the same pages, in both themes, on German text with `ß` and umlauts, and on a line of easily confused characters (`Il1|`, `0O`, `5S`, `rn/m`).
A face was ruled out for any letter that reads as unusual:

- Onest: a Cyrillic-style `y`.
- Public Sans and DM Sans: a `g` with a short, wide hook.
- Mona Sans: a one-story `ɑ`.
- Albert Sans: an old-style `&`, a `Q` with a detached tail, and a `1` without a flag.
- IBM Plex Sans, Atkinson Hyperlegible Next and Lexend: rejected on their overall look.
- Hanken Grotesk, Rethink Sans, Schibsted Grotesk and Manrope: dropped after the comparison in favor of the four finalists below.

The finalists, in order:

1. **Figtree**: conventional `a`, `g`, `y` and `ß`, distinct `Il1` and `0O`, and the most even texture in dense text.
2. **Plus Jakarta Sans**: the most polished look, but its `ß` reads like a Greek `β` and its `I`, `l` and `1` are nearly identical, which costs in technical text.
3. **Instrument Sans**: crisp and narrow, slightly cramped in dense paragraphs.
4. **Geist**: the most neutral, but stiff next to Figtree, and its tight shapes clump in dense text despite a large x-height.

## Decision

- Running text is Figtree, self-hosted as one variable woff2 (weights 300 to 900).
- Code, inline and in blocks, is Geist Mono.
- The text weight is `--text-weight: 450`; bold stays 600.
  The menu and the table of contents take `--text-weight + 50`, since they are set smaller and muted.
- Running text is 17px (`--text-size: 1.0625rem`) with a line height of 1.65.
- Paragraphs, lists, quotes and headings keep to `--measure: 38em`, about 80 characters a line.
  Code blocks and tables use the full column, `--content-max-width: 55rem`, which fits about 100 columns of code.
- The table of contents is 14px, the same size as the menu.

Under `hugo server`, a panel switches between the finalists and weights from 400 to 500, so a change can be tried on real pages; built sites never include it.

## Consequences

- Text reads at about 75 to 85 characters a line, and text is narrower than the code beneath it on wide screens.
- A site that wants another face overrides `--font-text` and ships its own font file; the measure and weights still apply.
- Revisit when a face clearly beats Figtree on the same comparison, using the development panel.

## References

- `assets/recto/recto.css`: the `@font-face` rules and the `--font-text`, `--font-mono`, `--text-size`, `--text-weight`, `--measure` and `--content-max-width` tokens.
- `static/recto/fonts/`: `figtree.woff2` and `OFL-figtree.txt`, `geist-mono.woff2` and `OFL-geist.txt`.
- `layouts/_partials/recto/dev-picker.html`: the development panel, included from `layouts/baseof.html` under `hugo.IsServer`.
- Figtree: https://github.com/erikdkennedy/figtree (SIL Open Font License 1.1).
