---
title: "isSafe"
sidebar:
  label: "isSafe"
description: "Whether an untrusted link may be followed: its scheme is one of `schemes`, or it has none (a path, a query or an anchor…"
version: "3.1.13"
---

Whether an untrusted link may be followed: its scheme is one of `schemes`, or it has none (a
path, a query or an anchor, which stays on the scheme of the page). Use it before putting a link
from a user, a file or an API in an `href` or in `window.open`, where `javascript:` runs code.

The scheme is read as a browser reads it, whatever hides it: it ignores spaces and control
characters around the link, and tabs and line breaks anywhere in it. Only the scheme is judged,
not where the link goes (see isExternal).

It uses no `URL` global, so it runs on every runtime. To resolve a safe link, use
`new URL(link, base)`.

> Available since v3.1.13

## Import

```ts
import { isSafe } from '@helpers4/url';
// or, from the all-in-one package (same code, one install):
import { isSafe } from 'helpers4/url';
```

## Signature


```ts
isSafe(url: string, schemes: readonly string[]): boolean
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `url` | `string` | The link, as written in the untrusted source |
| `schemes` | `readonly string[]` | The schemes to accept, in lower case and without the colon\. Defaults to `http`,   `https`, `mailto` and `tel`\. |

## Returns

`boolean` — `true` if the link has an accepted scheme or none. `localhost:3000` has the scheme
  `localhost`, for a browser too.

## Examples

### Check a link written by a user

A `javascript:` link runs code in the page, even when a tab or a line break hides it.

```ts
isSafe('https://example.com') // => true
isSafe('/about') // => true
isSafe('java\nscript:alert(1)') // => false
```

### Choose the schemes to accept

A link without a scheme is always accepted: it stays on the scheme of the page.

```ts
isSafe('mailto:me@example.com', ['https']) // => false
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/url/isSafe.ts)
