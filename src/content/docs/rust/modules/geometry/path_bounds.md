---
title: "path_bounds"
description: "The bounding box of SVG path data, e.g."
sidebar:
  label: "path_bounds"
---

The bounding box of SVG path data, e.g. to compute the `viewBox` of an icon.

It is the box of the drawn line itself: the control points of a curve, which the curve does not
reach, are not counted. The width of a stroke is not either.

## Import

```rust
use helpers4::geometry::path_bounds;
```

Cargo feature `geometry` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features geometry
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["geometry"] }
```

## Signature

```rust
pub fn path_bounds(d: &str) -> Result<Option<Rect>, ParsePathError>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `d` | `&str` | The path data. |

## Returns

`Result<Option<Rect>, ParsePathError>` — The bounding rectangle, or `None` for an empty path. A lone move (`"M5 5"`) counts as a point.

## Errors

A [`ParsePathError`](#error-type-parsepatherror) if `d` is not valid path data.

## Examples

```rust
use helpers4::geometry::{path_bounds, Rect};

assert_eq!(path_bounds("M10 10 h30 v-5 z")?, Some(Rect::new(10.0, 5.0, 30.0, 5.0)));
// The curve goes half-way to its control point.
assert_eq!(path_bounds("M0 0 Q5 10 10 0")?, Some(Rect::new(0.0, 0.0, 10.0, 5.0)));
assert_eq!(path_bounds("")?, None);
```

## Error type: ParsePathError

Why SVG path data could not be parsed.

```rust
use helpers4::geometry::ParsePathError;

#[non_exhaustive]
pub enum ParsePathError {
    /// The data does not start with a move (`M` or `m`).
    MissingMove,
    /// A letter that is not a path command.
    UnknownCommand {
        /// Byte offset of the letter in the input.
        index: usize,
    },
    /// A command is missing a number, or the text is not a number.
    ExpectedNumber {
        /// Byte offset where a number was expected.
        index: usize,
    },
    /// An arc flag is not `0` or `1`.
    ExpectedFlag {
        /// Byte offset where a flag was expected.
        index: usize,
    },
}
```

## Source

[src/geometry/path_bounds.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/geometry/path_bounds.rs#L36)
