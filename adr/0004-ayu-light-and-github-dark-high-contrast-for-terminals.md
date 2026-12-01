# 4. Ayu Light with a deeper red and yellow, and GitHub Dark High Contrast, for terminal sessions

**Status:** accepted; how `code.css` carries its colors superseded by [ADR 10](0010-illumines-default-terminal-theme.md) · **Date:** 2026-12-01 · supersedes the terminal colors of
[ADR 3](0003-captured-terminal-sessions-as-sgr-markers.md)

## Context

A terminal session's output takes its 16 base colors from one light and one dark terminal theme,
the `--ansi-0` to `--ansi-15` variables in `code.css`.
ADR 3 used illumine's default pair, GitHub Light High Contrast and GitHub Dark High Contrast.
In the dark theme that pair reads well on Carbonfox's background. In the light theme its yellows are
nearly black, so warnings lose their color, and several colors looked harsh next to Carbon Light's
code.
The light candidates were compared on real captures of cargo-feature-combinations, cooldown and
bumpversion, through the development panel's terminal picker: GitHub Light High Contrast and
Default, Catppuccin Latte, Dayfox, TokyoNight Day, Atom One Light, Rosé Pine Dawn, Xcode Light,
Alabaster, Ayu Light, Everforest Light and Solarized Light.

## Decision

- The dark theme keeps GitHub Dark High Contrast.
- The light theme is Ghostty's Ayu Light, whose soft colors suit Carbon Light best, with a deeper
  red and yellow so errors and warnings stand out:
  - red and bright red: Xcode Light's `#d12f1b`;
  - yellow: Alabaster's `#cb9000`;
  - bright yellow: `#e99816`, between the two yellows.
- `assets/recto/code.css` is
  `illumine css carbon-light carbonfox --terminal light="Ayu Light" --terminal dark="GitHub Dark High Contrast"`,
  followed by a block that sets those four variables.

iTerm2 Solarized Light and Xcode Light are the good alternatives. Solarized Light draws four of its
bright colors in gray, so cooldown's package names and statuses lose their color; Xcode Light's
yellow is brown and its cyan purple.
Under `hugo server`, the development panel offers them and the other candidates, from
`assets/recto/dev/terminal-themes.css`; built sites never include them.

## Consequences

- Ayu Light's colors are light: on the `#f4f4f4` code background most are between 2:1 and 3.3:1, and
  bright yellow is 2.1:1. Output stays readable but recedes, while the command line and errors stand
  out.
- `code.css` is no longer only `illumine css` output: after regenerating it, add the four overrides
  back.
- A site that wants another pair writes its own `code.css` with `illumine css` and the `--terminal`
  names of its choice, and a site that wants one color changed overrides one `--ansi-N` variable in
  `custom.css`.

## References

- `assets/recto/code.css` and `assets/recto/dev/terminal-themes.css`.
- `layouts/_partials/recto/dev-picker.html`: the development panel.
- illumine's terminal themes: https://github.com/romnn/illumine.
