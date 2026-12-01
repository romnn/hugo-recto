---
title: Guide
description: Code blocks, tabs and documented names.
weight: 1
---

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

## Configuration

The {{< def "flag-config" >}}--config <path>{{< /def >}} flag names the configuration file.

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

A hand-written session is a `console` block:

```console
$ cargo install --locked \
    example
$ example --version
example 1.0.0
```

See [the Hugo documentation](https://gohugo.io/documentation/), or ask in [the Hugo forum](https://discourse.gohugo.io/).
