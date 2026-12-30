---
title: "byte_to_utf16_offset"
description: "The position in UTF-16 code units of a byte offset, the inverse of utf16_to_byte_offset."
sidebar:
  label: "byte_to_utf16_offset"
---

The position in UTF-16 code units of a byte offset, the inverse of [`utf16_to_byte_offset`](/rust/modules/string/utf16_to_byte_offset/).

An offset in the middle of a character moves to the end of that character, and an offset past
the end is the end of the text.

## Import

```rust
use helpers4::string::byte_to_utf16_offset;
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
pub fn byte_to_utf16_offset(text: &str, byte: usize) -> usize
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `&str` | The text. |
| `byte` | `usize` | The position, in bytes from the start. |

## Returns

`usize` — The position in UTF-16 code units.

## Examples

```rust
use helpers4::string::byte_to_utf16_offset;

let text = "é👍!";
assert_eq!(text.find('!').map(|at| byte_to_utf16_offset(text, at)), Some(3));
```

## Source

[src/string/utf16_offset.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/string/utf16_offset.rs#L66)
