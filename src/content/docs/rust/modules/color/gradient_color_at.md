---
title: "gradient_color_at"
description: "The color of a gradient at a position, for a color scale (a heat map, a gauge) or for a renderer that has no gradient of that kind."
sidebar:
  label: "gradient_color_at"
---

The color of a gradient at a position, for a color scale (a heat map, a gauge) or for a
renderer that has no gradient of that kind.

The colors are mixed in sRGB with a straight alpha, channel by channel, as SVG gradients do.
CSS gradients mix premultiplied colors, which only differs between two stops of different
opacity. The first and the last colors go on past their stops.

Stops are read in the order given: as in SVG and CSS, one placed before the previous one is
moved to it. Where several stops share a position, the color changes at once, and the position
itself has the last of their colors.

## Import

```rust
use helpers4::color::gradient_color_at;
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

## Signature

```rust
pub fn gradient_color_at(stops: &[ColorStop], t: f64) -> Option<Rgba>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `stops` | `&[ColorStop]` | The colors of the gradient. |
| `t` | `f64` | The position, `0.0` to `1.0` from the start to the end. A `NaN` is the start. |

## Returns

`Option<Rgba>` — The color, or `None` without any stop.

## Examples

```rust
use helpers4::color::{gradient_color_at, ColorStop, Rgba};

let scale = [
    ColorStop::new(0.0, Rgba::new(0, 0, 255, 255)),
    ColorStop::new(1.0, Rgba::new(255, 0, 0, 255)),
];
assert_eq!(gradient_color_at(&scale, 0.5), Some(Rgba::new(128, 0, 128, 255)));
assert_eq!(gradient_color_at(&scale, 2.0), Some(Rgba::new(255, 0, 0, 255)));
assert_eq!(gradient_color_at(&[], 0.5), None);
```

## Source

[src/color/gradient_color_at.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/color/gradient_color_at.rs#L76)
