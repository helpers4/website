---
title: "image_size"
description: "Reads the size of a PNG, JPEG, GIF or WebP image from its header, without decoding it, for instance to reserve its place in a page or to refuse one that is too large."
sidebar:
  label: "image_size"
---

Reads the size of a PNG, JPEG, GIF or WebP image from its header, without decoding it, for
instance to reserve its place in a page or to refuse one that is too large.

It is the size of the stored pixels: the orientation a camera writes in the EXIF data of a
JPEG is not applied, so a photo to be shown turned by 90 degrees has its sides swapped. For
an animation, it is the size of the whole canvas.

The header is not to be trusted more than the file: a small file can announce a huge image.

## Import

```rust
use helpers4::bytes::image_size;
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
pub fn image_size(bytes: &[u8]) -> Option<(u32, u32)>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `bytes` | `&[u8]` | The file, or its start. 30 bytes are enough but for a JPEG, whose size comes after its metadata. |

## Returns

`Option<(u32, u32)>` — `(width, height)` in pixels, or `None` for another format, a truncated header or an empty image.

## Examples

```rust
use helpers4::bytes::image_size;

assert_eq!(image_size(b"GIF89a\x20\x03\x58\x02"), Some((800, 600)));
assert_eq!(image_size(b"hello"), None);
```

## Source

[src/bytes/image_size.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/bytes/image_size.rs#L80)
