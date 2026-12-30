---
title: "read_limited"
description: "Reads a source to its end, but fails once it gives more than max bytes: for an upload, a response or a compressed stream from someone else, whose real size is known only by reading it."
sidebar:
  label: "read_limited"
---

Reads a source to its end, but fails once it gives more than `max` bytes: for an upload, a
response or a compressed stream from someone else, whose real size is known only by reading it.

`reader.take(max)` alone stops without a word, and leaves truncated data that looks complete.

## Import

```rust
use helpers4::bytes::read_limited;
```

Cargo feature `bytes` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features bytes
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["bytes"] }
```

## Signature

```rust
pub fn read_limited(mut reader: impl Read, max: u64) -> Result<Vec<u8>>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `reader` | `impl Read` | The source. Pass `&mut reader` to keep it. |
| `max` | `u64` | The most bytes to accept. |

## Returns

`Result<Vec<u8>>` — Everything the source gave.

## Errors

An error of kind `ErrorKind::FileTooLarge` when there are more than `max` bytes (one byte
past the limit is read to know it), or the error of the source.

## Examples

```rust
use helpers4::bytes::read_limited;
use std::io::ErrorKind;

assert_eq!(read_limited(&b"hello"[..], 5)?, b"hello");
let error = read_limited(std::io::repeat(0), 1000).unwrap_err();
assert_eq!(error.kind(), ErrorKind::FileTooLarge);
```

## Source

[src/bytes/read_limited.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/bytes/read_limited.rs#L37)
