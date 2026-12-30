---
title: "createModuleWorker"
sidebar:
  label: "createModuleWorker"
description: "Starts a module worker, even from a script on another origin, such as a library loaded from a CDN: a browser refuses `n…"
version: "3.1.13"
---

Starts a module worker, even from a script on another origin, such as a library loaded from a
CDN: a browser refuses `new Worker(url)` there. The worker is then a one-line script of the page
that imports the real one.

For a script on another origin, the server must allow it to be imported (CORS), and a
`Content-Security-Policy` of the page must allow `blob:` in `worker-src`. In the worker,
`import.meta.url` is still the address of the real script.

Bundlers only find the script of a worker in `new Worker(new URL('./job.js', import.meta.url),
{ type: 'module' })` written in place: use this helper with the address of a file that exists as
it is.

> Available since v3.1.13

## Import

```ts
import { createModuleWorker } from '@helpers4/browser';
// or, from the all-in-one package (same code, one install):
import { createModuleWorker } from 'helpers4/browser';
```

## Signature


```ts
createModuleWorker(url: string | URL, options: Omit<WorkerOptions, "type">): Worker
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `url` | `string \| URL` | The address of the script, relative to the page when it is not complete |
| `options` | `Omit<WorkerOptions, "type">` | The `name` and `credentials` of the worker |

## Returns

`Worker` — The worker

## Examples

### Start a worker published on a CDN

A browser refuses a worker script of another origin; it is imported from a script of the page instead.

```ts
const worker = createModuleWorker('https://cdn.example.com/lib@1.2.3/worker.mjs');
worker.postMessage('go');
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/browser/createModuleWorker.ts)
