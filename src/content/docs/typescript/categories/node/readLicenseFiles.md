---
title: "readLicenseFiles"
sidebar:
  label: "readLicenseFiles"
description: "Reads the licence texts a package ships (licence, notice and copyright files, and the `LICENSES` folder of the REUSE co…"
version: "3.1.13"
---

Reads the licence texts a package ships (licence, notice and copyright files, and the `LICENSES`
folder of the REUSE convention), to include them in what you distribute, as most licences ask.

> Available since v3.1.13

## Import

```ts
import { readLicenseFiles } from '@helpers4/node';
// or, from the all-in-one package (same code, one install):
import { readLicenseFiles } from 'helpers4/node';
```

## Signature


```ts
readLicenseFiles(dir: string): Promise<LicenseFile[]>
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `dir` | `string` | The folder of the package\. Its subfolders are not searched, except `LICENSES`\. |

## Returns

`Promise<LicenseFile[]>` — The files sorted by name, or an empty array when the package ships none

## Examples

### Collect the licence of a dependency

For the third-party notices of an application or a bundle.

```ts
const files = await readLicenseFiles('node_modules/some-package');
files.map(({ name }) => name) // => ['LICENSE', 'NOTICE.txt']
```

## Related Types

### `LicenseFile`

A file found by readLicenseFiles.

```ts
interface LicenseFile {
  name: string;
  text: string;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/node/readLicenseFiles.ts)
