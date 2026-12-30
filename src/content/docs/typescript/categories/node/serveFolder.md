---
title: "serveFolder"
sidebar:
  label: "serveFolder"
description: "Serves the files of a folder over HTTP, for end-to-end tests, a link checker, screenshots or a local preview."
version: "3.1.13"
---

Serves the files of a folder over HTTP, for end-to-end tests, a link checker, screenshots or a
local preview. It is not made for the internet: it reads whole files in memory, without cache,
compression nor partial answers.

As a static host does, `/about` gives `about` or `about.html`, `/docs/` gives `docs/index.html`,
`/docs` goes to `/docs/` when it is a folder with an index, and a missing page gives the
`404.html` of the folder, if it has one, with the status 404. A path cannot lead out of the
folder, but symbolic links are followed.

> Available since v3.1.13

## Import

```ts
import { serveFolder } from '@helpers4/node';
// or, from the all-in-one package (same code, one install):
import { serveFolder } from 'helpers4/node';
```

## Signature


```ts
serveFolder(root: string, options: ServeFolderOptions): Promise<FolderServer>
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `root` | `string` | The folder |
| `options` | `ServeFolderOptions` | Port, headers, own answers and cancellation, see ServeFolderOptions |

## Returns

`Promise<FolderServer>` — The server, once it listens

## Examples

### Test a built site

Serves the folder on a free port, with the clean addresses of a static host.

```ts
const site = await serveFolder('dist');
const page = await fetch(`${site.origin}/about`); // dist/about.html
await site.close();
```

## Related Types

### `FolderResponse`

An answer made by ServeFolderOptions.respond.

```ts
interface FolderResponse {
  body: string | Uint8Array<ArrayBufferLike>;
  status?: number;
  type?: string;
}
```

### `FolderServer`

A server started by serveFolder.

```ts
interface FolderServer {
  origin: string;
  close(): Promise<void>;
}
```

### `ServeFolderOptions`

Options of serveFolder.

```ts
interface ServeFolderOptions {
  headers?: Readonly<Record<string, string>>;
  host?: string;
  port?: number;
  respond?: function;
  signal?: AbortSignalLike;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/node/serveFolder.ts)
