---
title: Guide
description: Code blocks, tabs and documented names.
weight: 1
---

# Code blocks, tabs and names

This page shows the blocks a page can use, from a command to a captured terminal session.

## Install

{{< tabs group="install" >}}
{{< tab name="cargo" label="Cargo" >}}
```bash
cargo install --locked example
```
{{< /tab >}}
{{< tab name="brew" label="Homebrew" >}}
```bash
brew install example
```
{{< /tab >}}
{{< /tabs >}}

Or run the install script:

```sh
curl -fsSL https://example.com/install.sh | sh -s -- --to ~/.local/bin
```

A `console` block of one command looks the same, and its copy leaves out the prompt:

```console
$ example --version
```

Then set up a project and build it:

```sh
example init my-project
cd my-project
example build --release
```

A shell file keeps its name above it, even when it is one line:

```sh {title=".envrc"}
export EXAMPLE_HOME="$PWD/.example"
```

## Configuration

The {{< def "flag-config" >}}--config <path>{{< /def >}} flag names the configuration file.

A documented name moves to the next line whole too, and wraps only when it is longer than a line, such as
{{< def "flag-log-format" >}}--log-format-for-continuous-integration <format>{{< /def >}} on a phone.

Inline code moves to the next line whole, such as `--panic-on-warning`, `foo-bar-baz-qux`,
`layouts/_markup/render-codeblock.html` and `https://example.com/install.sh`, and breaks only when it
is longer than a line, as `markup.goldmark.renderHooks.image.useEmbedded` does on a phone.
Code with spaces, such as `cargo install --locked --features "tls compression" example`, breaks
only at its spaces, so each word stays whole (`--tool cargo`, `--countdown soonest`).

```toml {title="example.toml", hl_lines=[2]}
[output]
dir = "generated"
```

### Long examples

```rust {collapse=3}
fn main() {
    let names = ["one", "two", "three"];
    for name in names {
        println!("{name}");
    }
}
```

## Terminal sessions

A captured session keeps the colors its command printed, in illumine's `default` terminal theme.
[ghost-shot](https://github.com/romnn/ghost-shot) has the same `default`, so a README screenshot it renders in that theme matches the site's sessions:

{{< terminal "bump" >}}

A line wider than the block scrolls sideways, as in any other code block, so output keeps the columns it was printed in:

{{< terminal "summary" >}}

A tab or a card can hold a session or a documented name as well:

{{< tabs group="bump" >}}
{{< tab name="session" label="Session" >}}
{{< terminal "bump" >}}
{{< /tab >}}
{{< tab name="config" label="Configuration" >}}
With {{< def "key-dry-run" >}}dry-run{{< /def >}} set, a plain `bumpversion patch` only looks too:

```toml
[tool.bumpversion]
dry-run = true
```
{{< /tab >}}
{{< /tabs >}}

A hand-written session is a `console` block:

```console
$ cargo install --locked \
    example
$ example --version
example 1.0.0
```

See [the Hugo documentation](https://gohugo.io/documentation/), or ask in [the Hugo forum](https://discourse.gohugo.io/).
