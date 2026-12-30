---
title: "bytes"
description: "Helpers for byte slices and sizes that the standard library does not provide."
sidebar:
  label: "≡ Overview"
  order: 0
---

Helpers for byte slices and sizes that the standard library does not provide.

Reading integers at an offset without panicking, a [`ByteReader`](/rust/modules/bytes/bytereader/) cursor for binary formats
(fixed-size values, LEB128 varints, zigzag, NUL-terminated strings), a byte-slice search, a
constant-time comparison, XOR, human-readable sizes (`1.5 KiB`) in both directions, and the
media type of an image from its first bytes or of a file from its extension, the size of an image
from its header, and reading a source with a limit.

## Install

Cargo feature `bytes` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features bytes
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["bytes"] }
```

Import path: `helpers4::bytes`.

## Items

| Item | What it does |
| --- | --- |
| [`ByteReader`](/rust/modules/bytes/bytereader/) | A cursor over a byte slice, for decoding binary formats: fixed-size integers and floats, LEB128 varints (signed ones zigzag-encoded), byte runs and NUL-terminated strings. |
| [`constant_time_eq`](/rust/modules/bytes/constant_time_eq/) | Compares two byte slices without stopping at the first difference. |
| [`Endian`](/rust/modules/bytes/endian/) | The byte order of a multi-byte integer. |
| [`find`](/rust/modules/bytes/find/) | The index of the first occurrence of `needle` in `haystack`. |
| [`format_size`](/rust/modules/bytes/format_size/) | Formats a number of bytes with a binary unit and at most one decimal, such as `"1.5 KiB"`. |
| [`image_size`](/rust/modules/bytes/image_size/) | Reads the size of a PNG, JPEG, GIF or WebP image from its header, without decoding it, for instance to reserve its place in a page or to refuse one that is too large. |
| [`media_type_of`](/rust/modules/bytes/media_type_of/) | Finds the media type of an image from its first bytes (its magic number), whatever its name says: PNG, JPEG, GIF, WebP, AVIF and SVG. |
| [`media_type_of_path`](/rust/modules/bytes/media_type_of_path/) | Finds the media type of a file from the extension of its path or URL: images, fonts, web documents, scripts and styles, data, audio and video. |
| [`parse_size`](/rust/modules/bytes/parse_size/) | Parses a human-written size such as `"1.5 KiB"`, `"10MB"` or `"512"` into a number of bytes. |
| [`read_limited`](/rust/modules/bytes/read_limited/) | Reads a source to its end, but fails once it gives more than `max` bytes: for an upload, a response or a compressed stream from someone else, whose real size is known only by reading it. |
| [`read_u16`](/rust/modules/bytes/read_u16/) | Reads a `u16` from `bytes` at `offset`, in the given byte order. |
| [`read_u32`](/rust/modules/bytes/read_u32/) | Reads a `u32` from `bytes` at `offset`, in the given byte order. |
| [`read_u64`](/rust/modules/bytes/read_u64/) | Reads a `u64` from `bytes` at `offset`, in the given byte order. |
| [`xor`](/rust/modules/bytes/xor/) | The bytewise XOR of two slices of the same length. |
| [`zigzag_decode`](/rust/modules/bytes/zigzag_decode/) | Reverses `zigzag_encode`: `0, 1, 2, 3, 4, ...` become `0, -1, 1, -2, 2, ...`. |
| [`zigzag_encode`](/rust/modules/bytes/zigzag_encode/) | Maps a signed integer to an unsigned one so that small magnitudes stay small: `0, -1, 1, -2, 2, ...` become `0, 1, 2, 3, 4, ...`. |

## Error types

Documented on the page of the helper that returns them.

| Type | Returned by |
| --- | --- |
| [`ParseSizeError`](/rust/modules/bytes/parse_size/#error-type-parsesizeerror) | [`parse_size`](/rust/modules/bytes/parse_size/) |
