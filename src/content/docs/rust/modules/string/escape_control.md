---
title: "escape_control"
description: "Makes the control characters of untrusted text visible, so that it can be printed in a terminal or written in a log: a name cannot clear the screen, forge a log line or show itself in another order than it is."
sidebar:
  label: "escape_control"
---

Makes the control characters of untrusted text visible, so that it can be printed in a
terminal or written in a log: a name cannot clear the screen, forge a log line or show itself
in another order than it is.

Control characters (escape sequences, line breaks, tabs), line and paragraph separators and
bidirectional controls are written as Rust writes them, such as `\n` or `\u{1b}`. Everything
else is kept, accents and emoji included. A backslash is kept too: the result is meant to be
read, not decoded.

To remove the colors of a text instead, see `ansi::strip`.

## Import

```rust
use helpers4::string::escape_control;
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
pub fn escape_control(s: &str) -> Cow<'_, str>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `s` | `&str` | The text to show. |

## Returns

`Cow<'_, str>` — The printable text, borrowed when there is nothing to escape.

## Examples

```rust
use helpers4::string::escape_control;

assert_eq!(escape_control("a\nb"), "a\\nb");
assert_eq!(escape_control("\u{1b}[2Jgone"), "\\u{1b}[2Jgone");
assert_eq!(escape_control("café"), "café");
```

## Source

[src/string/escape_control.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/string/escape_control.rs#L50)
