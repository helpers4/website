---
title: "relativeURLToAbsolute"
sidebar:
  label: "relativeURLToAbsolute"
description: "Converts a relative URL to an absolute URL, using `base` when given, or else the current document base URI (and the win…"
version: "3.1.13"
---

Converts a relative URL to an absolute URL, using `base` when given, or else the current
document base URI (and the window origin when the document has none).

It is resolved as a browser resolves a link on the page `base`: `x` is next to the page, `/x` at
the root of the site, `../x` one folder up, `?q` and `#a` on the page itself. To keep a prefix,
end the base with a slash and start the URL without one: `users` on `https://example.com/api/`.

Unlike `new URL(url, base)`, the result stays on the site of the base, unless the URL is a
complete `http(s)://` one, which is returned as it is: `//host/x` and `javascript:x` are read as
paths, and duplicate slashes in the path are removed.

Works outside a browser as long as `base` is passed; without `base` and without a document it
throws a `TypeError`, since there is nothing to resolve against.

> Available since v1.0.0

## Import

```ts
import { relativeURLToAbsolute } from '@helpers4/url';
// or, from the all-in-one package (same code, one install):
import { relativeURLToAbsolute } from 'helpers4/url';
```

## Signature


```ts
relativeURLToAbsolute(relativeUrl: string, base?: string): string
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `relativeUrl` | `string` | The relative URL to convert |
| `base` | `string` | The URL to resolve against\. Defaults to the document base URI\. *(optional)* |

## Returns

`string` — The absolute URL

## Examples

### Convert a relative URL to absolute

Resolves a URL on the current page, as the browser does for a link, cleaning duplicate slashes.

```ts
relativeURLToAbsolute('/api/data')
// => 'http://localhost/api/data' (depends on document.baseURI)
```

### Resolve against an explicit base, with no browser

Pass a base to use it in Node.js or during server-side rendering.

```ts
relativeURLToAbsolute('/api/data', 'https://example.com')
// => 'https://example.com/api/data'
```

### Resolve a link found on a page

A path without a leading slash is next to the page, and `..` goes one folder up.

```ts
relativeURLToAbsolute('../img/logo.svg', 'https://example.com/docs/intro.html')
// => 'https://example.com/img/logo.svg'
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/url/relativeURLToAbsolute.ts)
