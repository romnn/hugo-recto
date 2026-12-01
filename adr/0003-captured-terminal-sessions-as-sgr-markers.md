# 3. Captured terminal sessions as SGR markers

**Status:** accepted; its terminal colors superseded by [ADR 4](0004-ayu-light-and-github-dark-high-contrast-for-terminals.md) · **Date:** 2026-12-01

## Context

Documentation shows shell sessions: a `$ command` line, then what it printed.
A site captures real output by running its binary through a pipe with color forced, and the reader should see the colors the command shows in a terminal, in light and dark mode.
The `$` lines should be highlighted as commands.

Raw escape bytes cannot stay in a page's text: Hugo copies that text into RSS, the search index and a plain `hugo server` preview, where `ESC [38;5;10m` shows up as `[38;5;10m`.
Converting captures to HTML before the build, as some sites did with terminal-to-html and a `terminal` shortcode of their own, gives a second highlighter whose `$` lines stay plain, and per-site CSS.

## Decision

- A site commits raw captures as `assets/terminals/<name>.ansi`: one or more `$ command` lines, each followed by its output, with SGR escape sequences only.
- `{{< terminal "name" >}}` renders a capture as a `console` code block, through the same render hook as a fenced block, so it gets the terminal header and the copy button.
  It replaces each SGR sequence with an empty `<span data-sgr="…">` marker, and fails the build when any other escape byte is left, such as a cursor movement.
- illumine turns a `console` block into the session: `$` lines and their `\` continuations as Bash, output in the styles its markers select, with the 16 base colors from `--ansi-0` to `--ansi-15`.
- The Markdown copy writes the capture as a `console` fence without its escape sequences.
  Nothing else strips anything: the HTML carries no escape byte, so RSS and the search index carry none either.
- A hand-written session is a ```` ```console ```` fence with `$ ` lines.
- The copy button of a `console` block copies only its commands, without their prompts, or all of it when it has none.
- `assets/recto/code.css` takes the terminal colors from illumine's default pair, Ghostty's GitHub Light High Contrast and GitHub Dark High Contrast.

## Consequences

- A capture may hold SGR sequences only: one with any other escape sequence, such as the erase `ESC [K` that gcc writes even through a pipe, fails the build until the capture script takes it out.
- A site changes one terminal color with one line of CSS, such as `:root { --ansi-240: light-dark(#d0d7de, #484f58); }`, or the whole pair by writing its own `code.css` with `illumine css <light> <dark> --terminal light=<name> --terminal dark=<name>`.
- Without illumine, as in a plain `hugo server` preview, a session shows its text without colors.
- Hugo reads shortcode syntax in a capture, such as output that prints `{{< name >}}`, as a shortcode; such output belongs in a hand-written block.

## References

- `layouts/_shortcodes/terminal.html`, `layouts/_shortcodes/terminal.md` and `layouts/_partials/recto/terminal.html`.
- `assets/recto/recto.js`: the copy rule.
- illumine's shell sessions and terminal themes: https://github.com/romnn/illumine.
