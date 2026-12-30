---
title: "Url Helpers"
sidebar:
  label: "≡ Overview"
  order: 0
---

Utility functions for working with url operations.

## Functions

| Function | Description |
|----------|-------------|
| [`cleanPath`](./cleanpath/) | Clean an URL by removing duplicate slashes\. |
| [`extractPureURI`](./extractpureuri/) | Extracts the pure URI from a URL by removing query parameters and fragments\. |
| [`isExternal`](./isexternal/) | Whether a link points to another origin than `base`: an absolute `http(s)` URL or a protocol\-relative one \(\`//host/path… |
| [`isSafe`](./issafe/) | Whether an untrusted link may be followed: its scheme is one of `schemes`, or it has none \(a path, a query or an anchor… |
| [`onlyPath`](./onlypath/) | Extract only the path from an URI with optional query and fragments\. |
| [`parsePackageRepository`](./parsepackagerepository/) | Parse the `repository` field from `package.json` into a structured object\. |
| [`relativeURLToAbsolute`](./relativeurltoabsolute/) | Converts a relative URL to an absolute URL, using `base` when given, or else the current document base URI \(and the win… |
| [`withLeadingSlash`](./withleadingslash/) | Adds a leading slash `/` to the given URL if it is not already present\. |
| [`withoutLeadingSlash`](./withoutleadingslash/) | Removes the leading slash `/` from the given URL if it is present\. |
| [`withoutTrailingSlash`](./withouttrailingslash/) | Removes the trailing slash `/` from the given URL if it is present\. |
| [`withTrailingSlash`](./withtrailingslash/) | Adds a trailing slash `/` to the given URL if it is not already present\. |

