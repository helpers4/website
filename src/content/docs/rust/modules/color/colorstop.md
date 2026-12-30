---
title: "ColorStop"
description: "One color of a gradient and where it sits."
sidebar:
  label: "ColorStop"
---

One color of a gradient and where it sits.

## Import

```rust
use helpers4::color::ColorStop;
```

Cargo feature `color` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features color
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["color"] }
```

## Definition

```rust
pub struct ColorStop { /* private fields */ }
```

## Examples

```rust
use helpers4::color::{ColorStop, Rgba};

let half_red = ColorStop::new(0.5, Rgba::new(255, 0, 0, 255));
assert_eq!(half_red.offset, 0.5);
```

## Source

[src/color/gradient_color_at.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/color/gradient_color_at.rs#L18)
