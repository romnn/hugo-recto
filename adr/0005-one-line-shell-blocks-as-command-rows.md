# 5. One-line shell blocks as command rows

**Status:** accepted; its wrapping of a long command superseded by [ADR 9](0009-shell-sessions-scroll-like-other-code.md), and the terminal header of a multi-line block by [ADR 11](0011-only-a-title-makes-a-code-header.md) · **Date:** 2026-12-01

## Context

Every `sh`, `bash`, `shell` and `console` block had a terminal header: a bar with a terminal glyph, the word "Terminal" and the copy button.
Most shell blocks in documentation are one command, such as an install command, and for those the bar is as tall as the code it labels, so a page of commands looks heavier than its content, and the copy button sits in the bar rather than beside the command.
Sites worked around it with a `command` shortcode of their own, as gh-runner did, which renders a command as a plain row with a copy button and leaves highlighting, the copy rule and the Markdown copy to each site.

## Decision

- A shell block of one line without a `title` renders as a command row: the code block's background and border, the command, and its copy button at the row's end, with no header.
  The render hook decides it from the block alone, so a site writes an ordinary fence and needs no shortcode.
- The row's copy button always shows, where a block's button shows only under the pointer, since copying is what the row is for.
- A command written without a prompt gets a faint `$ ` drawn before it in CSS, which a copy and a selection leave out, so the row reads as a command to run without the header that said so.
- A one-line `console` block, a `$ command` without output, gets the same row: its own prompt takes the same faint color, and the copy rule still leaves the prompt out.
  A one-line `sh` block written with its `$ ` prompt is treated as that `console` line, so its prompt shows once and is not copied.
  A session with output has more than one line and keeps its header.
- A block with a `title` keeps its header even when it is one line, since the title names a file or says what the block is.
  A multi-line block keeps the terminal header.
- A command row has no line numbers, even where the site turns them on.
- A command too long for the row wraps, its further rows hanging under the command past the prompt, so the whole command can be read before it is run.

## Consequences

- The fence stays the one way to write a command: highlighting by illumine, the copy rule and the Markdown copy work as for any block.
- A one-line `console` block and a one-line `sh` block look the same, so an author need not choose between them for a single command.
- A one-line block that is not a command, such as a lone line of output in an `sh` block, also gets a prompt; such text belongs in a `text` or `console` block.
- A site's own `command` shortcode can go, with its rules in `custom.css`.

## References

- `layouts/_markup/render-codeblock.html`: `$command`.
- `assets/recto/recto.css`: `.code--command`.
- `assets/recto/recto.js`: the copy rule of `console` blocks, from [ADR 3](0003-captured-terminal-sessions-as-sgr-markers.md).
