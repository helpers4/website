---
title: "is_safe"
description: "Whether an untrusted link may be followed: its scheme is one of schemes, or it has none (a path, a query or an anchor, which stays on the scheme of the page)."
sidebar:
  label: "is_safe"
---

Whether an untrusted link may be followed: its scheme is one of `schemes`, or it has none (a
path, a query or an anchor, which stays on the scheme of the page).

The scheme is read as a browser reads it, not as [`Url::parse`](/rust/modules/env/parse/) does:
`"java\tscript:alert(1)"` is no valid URL, but a browser runs it. Only the scheme is judged, not
where the link goes: `//example.com` and `https://example.com` are both safe to open.

## Import

```rust
use helpers4::url::is_safe;
```

Cargo feature `url` (enabled by default). To compile only this module:

```sh
cargo add helpers4 --no-default-features --features url
```

or in `Cargo.toml`:

```toml
[dependencies]
helpers4 = { version = "0.0.13", default-features = false, features = ["url"] }
```

## Signature

```rust
pub fn is_safe(url: &str, schemes: &[&str]) -> bool
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `url` | `&str` | The link, as written in the untrusted source. |
| `schemes` | `&[&str]` | The schemes to accept, in lower case and without the colon. `["http", "https", "mailto", "tel"]` suits the links of a document. |

## Returns

`bool` — `true` if the link has an accepted scheme or none. `localhost:3000` has the scheme
`localhost`, for a browser too.

## Examples

```rust
use helpers4::url::is_safe;

let schemes = ["http", "https", "mailto"];
assert!(is_safe("https://example.com", &schemes));
assert!(is_safe("/about?tab=1#team", &schemes));
assert!(!is_safe("javascript:alert(1)", &schemes));
assert!(!is_safe(" java\nscript:alert(1)", &schemes));
```

## Source

[src/url/is_safe.rs](https://github.com/helpers4/rust/blob/v0.0.13/src/url/is_safe.rs#L51)
