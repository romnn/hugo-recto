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

See [the Hugo documentation](https://gohugo.io/documentation/) for more.
