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
Code with spaces, such as `cargo install --locked --features "tls compression" example`, wraps
between its words like the text around it.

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

A captured session keeps the colors its command printed:

{{< terminal "bump" >}}

A long line wraps as a terminal would, and its further lines hang under it:

```console
$ example build --release --target x86_64-unknown-linux-gnu --features "tls compression metrics" --jobs 8
   Compiling example v1.0.0 (/home/user/my-project)
warning: the feature `metrics` is deprecated and will be removed in example 2.0; enable `telemetry` instead, which reports the same counters
    Finished `release` profile [optimized] target(s) in 41.27s
```

A session with marked lines keeps each line on one row, so the marks stay on their lines:

```console {hl_lines=[3]}
$ example check --all-targets --message-format short --config ./ci/example.toml
src/lib.rs:12:5: warning: unused variable `options`, prefix it with an underscore if it is intentionally unused
src/main.rs:40:9: error: expected `Config`, found `Option<Config>`; use `?` or `.unwrap_or_default()` to get the value
```

A hand-written session is a `console` block:

```console
$ cargo install --locked \
    example
$ example --version
example 1.0.0
```

See [the Hugo documentation](https://gohugo.io/documentation/), or ask in [the Hugo forum](https://discourse.gohugo.io/).
