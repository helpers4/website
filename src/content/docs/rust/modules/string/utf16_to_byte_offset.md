---
title: "utf16_to_byte_offset"
description: "The byte offset of a position counted in UTF-16 code units, as JavaScript, Java, the Language Server Protocol and many design files count them."
sidebar:
  label: "utf16_to_byte_offset"
---

The byte offset of a position counted in UTF-16 code units, as JavaScript, Java, the Language
Server Protocol and many design files count them.

A position in the middle of a character (between the two halves of a surrogate pair) moves to
the end of that character, and a position past the end is the end of the text, so the result
can always slice `text`.

## Import

```rust
use helpers4::string::utf16_to_byte_offset;
```

Cargo feature `string` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features string
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["string"] }
```

## Signature

```rust
pub fn utf16_to_byte_offset(text: &str, units: usize) -> usize
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `&str` | The text. |
| `units` | `usize` | The position, in UTF-16 code units from the start. |

## Returns

`usize` — The position in bytes, always on a character boundary.

## Examples

```rust
use helpers4::string::utf16_to_byte_offset;

let text = "é👍!";
assert_eq!(&text[utf16_to_byte_offset(text, 1)..], "👍!");
assert_eq!(&text[utf16_to_byte_offset(text, 3)..], "!");
assert_eq!(utf16_to_byte_offset(text, 99), text.len());
```

## Source

[src/string/utf16_offset.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/string/utf16_offset.rs#L32)
