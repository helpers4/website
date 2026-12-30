---
title: "parseFaces"
sidebar:
  label: "parseFaces"
description: "Reads the `@font-face` rules of a stylesheet, without a browser: to download the fonts of a Google Fonts sheet, embed t…"
version: "3.1.13"
---

Reads the `@font-face` rules of a stylesheet, without a browser: to download the fonts of a
Google Fonts sheet, embed them in an SVG or a PDF, or choose a file with pickClosest.

It reads quoted and unquoted names, `data:` files, variable fonts, `unicode-range`, and rules
inside `@media` or `@supports` (whose condition is not evaluated). As in a browser, a rule without
a family or without a file is left out, and the last of two same declarations wins.

> Available since v3.1.13

## Import

```ts
import { parseFaces } from '@helpers4/font';
// or, from the all-in-one package (same code, one install):
import { parseFaces } from 'helpers4/font';
```

## Signature


```ts
parseFaces(css: string): FontFaceRule[]
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `css` | `string` | The stylesheet\. `@import` rules are not followed\. |

## Returns

`FontFaceRule[]` — The rules, in their order. The addresses are as written: resolve them on the address of the
  stylesheet with `new URL(source.url, cssUrl)`.

## Examples

### List the font files of a stylesheet

Resolve each address on the address of the stylesheet to download it.

```ts
parseFaces(css).flatMap((face) => face.sources.map(({ url }) => new URL(url, 'https://example.com/css/fonts.css').href))
// => ['https://example.com/css/regular.woff2', 'https://example.com/css/bold.woff2']
```

### Choose the file for a weight

The rules can be given to pickClosest as they are.

```ts
pickClosest(parseFaces(css), { weight: 600 })?.sources[0].url // => 'bold.woff2'
```

## Related Types

### `FontFaceRule`

A `@font-face` rule. Its weight, style and stretch are the ones pickClosest compares.

```ts
interface FontFaceRule {
  family: string;
  maxStretch?: number;
  maxWeight?: number;
  sources: FontFaceSource[];
  stretch: number;
  style: "normal" | "italic" | "oblique";
  unicodeRange?: [first: number, last: number][];
  weight: number;
}
```

### `FontFaceSource`

A file listed by the `src` of a `@font-face` rule.

```ts
interface FontFaceSource {
  format?: string;
  url: string;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/font/parseFaces.ts)
