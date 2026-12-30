---
title: "escape_xml"
description: "Escapes text for an XML document: a text node or a quoted attribute value."
sidebar:
  label: "escape_xml"
---

Escapes text for an XML document: a text node or a quoted attribute value.

`&`, `<`, `>`, `"` and `'` become entities, and a carriage return becomes `&#13;`, which a
parser would otherwise turn into a line feed. The characters XML 1.0 forbids (most control
characters, U+FFFE and U+FFFF) become U+FFFD, the replacement character: they would make the
whole document unreadable, and [`escape_html`](/rust/modules/string/escape_html/) keeps them.

Tabs and line feeds are kept. In an attribute value, a parser reads them as spaces.

## Import

```rust
use helpers4::string::escape_xml;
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
pub fn escape_xml(s: &str) -> Cow<'_, str>
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `s` | `&str` | The text to escape. |

## Returns

`Cow<'_, str>` — The escaped text, borrowed when there is nothing to escape.

## Examples

```rust
use helpers4::string::escape_xml;

assert_eq!(escape_xml("Tom & \"Jerry\""), "Tom &amp; &quot;Jerry&quot;");
assert_eq!(escape_xml("a\u{0}b"), "a\u{fffd}b");
assert_eq!(escape_xml("plain"), "plain");
```

## Source

[src/string/escape_xml.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/string/escape_xml.rs#L40)
