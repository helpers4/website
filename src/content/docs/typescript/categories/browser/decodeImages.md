---
title: "decodeImages"
sidebar:
  label: "decodeImages"
description: "Waits until the `<img>` elements of an element can be painted without a flash, before showing a new screen, starting a…"
version: "3.1.13"
---

Waits until the `<img>` elements of an element can be painted without a flash, before showing a
new screen, starting a transition or taking a capture. The element itself counts if it is an
image, and it does not have to be in the page.

It never fails because of an image: a broken one is not waited for any longer. An image with
`loading="lazy"` out of the page may never load: remove the attribute, or set `timeoutMs`. To load
images from their addresses, see preloadImages.

> Available since v3.1.13

## Import

```ts
import { decodeImages } from '@helpers4/browser';
// or, from the all-in-one package (same code, one install):
import { decodeImages } from 'helpers4/browser';
```

## Signature


```ts
decodeImages(root: Element, options: DecodeImagesOptions): Promise<boolean>
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `root` | `Element` | The element that holds the images |
| `options` | `DecodeImagesOptions` | Time limit and cancellation, see DecodeImagesOptions |

## Returns

`Promise<boolean>` — A promise that resolves with `true` once every image is decoded, or `false` if one is
  broken or if the time ran out

## Examples

### Show a new screen once its images are ready

The old screen stays until then, at most one second.

```ts
const screen = renderScreen('checkout');
await decodeImages(screen, { timeoutMs: 1000 });
container.replaceChildren(screen);
```

## Related Types

### `DecodeImagesOptions`

Options of decodeImages.

```ts
interface DecodeImagesOptions {
  signal?: AbortSignalLike;
  timeoutMs?: number;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/browser/decodeImages.ts)
