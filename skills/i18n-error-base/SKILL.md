---
name: i18n-error-base
description: "Use when defining, refactoring, or translating Error classes with i18n-error-base and Valibot language settings. Covers installation, message registration, runtime resolution, type-safe constructors, and public error class design best practices."
---

# i18n-error-base

## Overview

`i18n-error-base` provides `I18nErrorBase`, a base `Error` class that resolves `message` dynamically on each read in sync with Valibot's `setGlobalConfig({ lang })`. When `lang` is unset, it is treated as `"en"`.

Define public concrete error classes by extending `I18nErrorBase`, and register per-language messages with `setErrorMessage`.

## Installation

```sh
npm i i18n-error-base
```

`valibot` is installed automatically as a regular dependency, not a peer dependency. The supported range is `>=0.28.0 <2.0.0`. `valibot` is not bundled, so it is also installed in the caller's environment.

## Basic Usage

```ts
import { setGlobalConfig } from "valibot";
import { I18nErrorBase, setErrorMessage } from "i18n-error-base";
import type { ErrorOptions } from "i18n-error-base";

export type NotFoundErrorMeta = {
  readonly resource: string;
};

export type NotFoundErrorArgs = NotFoundErrorMeta & ErrorOptions;

export class NotFoundError extends I18nErrorBase<NotFoundErrorMeta> {
  static {
    this.prototype.name = "NotFoundError";
  }

  public constructor(args: NotFoundErrorArgs) {
    const { resource, ...options } = args;
    super({ resource }, (meta) => `Resource not found: ${meta.resource}`, options);
  }
}

setErrorMessage(NotFoundError, (meta) => `Resource missing: ${meta.resource}`, "ja");
setErrorMessage(NotFoundError, (meta) => `Resource not found: ${meta.resource}`, "en");

const error = new NotFoundError({ resource: "user" });

setGlobalConfig({ lang: "ja" });
console.log(error.message);

setGlobalConfig({ lang: "en" });
console.log(error.message);

setGlobalConfig({ lang: "fr" });
console.log(error.message);
```

In the example above, `error.message` returns the registered message `Resource missing: user` for `ja`, the registered message `Resource not found: user` for `en`, and the constructor's default message `Resource not found: user` for the unregistered `fr`. To pass `cause`, specify it as `ErrorOptions`, as in `new NotFoundError({ resource: "user", cause })`.

## Message Resolution

`message` refers to the current `lang` and the registrations made with `setErrorMessage` every time it is read.

1. Get `lang` from `getGlobalConfig()`. When unset, it is `"en"`.
2. If a factory is registered for the combination of the class and `lang`, use the result of invoking it with the current `this.meta`.
3. If nothing is registered, use the constructor's default message. When the default message is a factory, it receives the current `this.meta` on the next read.
4. If `static prefix` is set, prepend it to the resolved message.

- Registrations made after instance creation or after the first read of `message` still take effect on the next and subsequent reads of existing instances.
- `meta` is a public, writable property. Changes take effect on the next read.
- `static prefix` is ignored when it is an empty string. It is inherited by subclasses.
- `cause` can be passed as `ErrorOptions`.
- `message` is enumerable. `instanceof Error`, `instanceof I18nErrorBase`, and `instanceof <ConcreteClass>` all hold.
- `toString()` includes the resolved message.

```ts
class PrefixedError extends I18nErrorBase<{ readonly code: string }> {
  static {
    this.prefix = "[ERROR] ";
  }
}

setErrorMessage(PrefixedError, (meta) => `Code: ${meta.code}`, "ja");
const error = new PrefixedError({ code: "ERR" }, "default message");

setGlobalConfig({ lang: "ja" });
console.log(error.message);

setGlobalConfig({ lang: "en" });
console.log(error.message);
```

In this example, the `ja` message is `[ERROR] Code: ERR` and the `en` message is `[ERROR] default message`.

## `setErrorMessage` Specification

```ts
function setErrorMessage<TReference extends I18nErrorBaseConstructor>(
  reference: TReference,
  message: string | ((meta: InstanceType<TReference>["meta"]) => string),
  lang: string | Iterable<string>,
): void;
```

- Registrations are managed per class. Registrations on a parent class are not inherited by subclasses. They are used only when the constructor at registration time and the constructor at reference time match, not based on inheritance.
- `message` accepts either a string or a `(meta) => string` factory. The type of the factory's `meta` is inferred from the target class.
- `lang` accepts a single language code or an iterable such as an array.
- Re-registering the same class and language overwrites the previous registration.
- Language codes are not normalized. `"en"` and `"en-US"` are treated as separate keys, so register the required codes explicitly. There is no fallback chain.

```ts
setErrorMessage(PrefixedError, (meta) => `Code: ${meta.code}`, ["ja", "ja-JP"]);
setErrorMessage(PrefixedError, "An error occurred", ["en", "en-US"]);
```

## Types and Constructors

The type argument `TMeta` of `I18nErrorBase<TMeta extends ErrorMeta | undefined>` is either a metadata type or `undefined`. `ErrorMeta` is a type with readonly optional properties.

```ts
type ErrorMeta = {
  readonly [prop: string]: unknown;
};
```

The constructor takes `meta`, a message (a string or `MessageFactory<TMeta>`), and optional `ErrorOptions`. When `TMeta` does not include `undefined`, `meta` is required.

```ts
new MyError(meta, message, options?)
```

When `TMeta` includes `undefined`, `meta` can be omitted. Use `I18nErrorBase<undefined>` for errors without metadata.

```ts
class NoMetaError extends I18nErrorBase<undefined> {}

const a = new NoMetaError("no meta");
const b = new NoMetaError(undefined, "no meta", { cause: new Error("cause") });
```

The first parameter of `setErrorMessage` uses `I18nErrorBaseConstructor`. It accepts derived classes with any argument signature, and classes that do not extend `I18nErrorBase` produce a type error.

```ts
interface I18nErrorBaseConstructor {
  new (...args: any[]): I18nErrorBase;
}
```

## Best Practices

### 1. Do not take the message as a constructor argument in public concrete classes

`message` is resolved on each read from `lang` and the registrations made with `setErrorMessage`. If a public concrete error class takes a message string or message factory as an argument, callers freeze the wording, which becomes inconsistent with language switching and registered messages.

Fix the default message inside the class, and use `setErrorMessage` for translations and overrides.

Recommended:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta) {
    super(meta, (meta) => `Example failed: ${meta.id}`);
  }
}
```

Avoid:

```ts
export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta, message: string) {
    super(meta, message);
  }
}
```

The `I18nErrorBase` base class constructor itself accepts a default message for unregistered languages as its `message` argument. This guideline concerns the design of public concrete classes, not the base class API specification.

### 2. Define and export a named readonly metadata type

When an error carries metadata, define a named readonly type (`export type ...Meta`) instead of an anonymous inline type, pass it to `I18nErrorBase<...Meta>`, and export it as part of the public API. It can be reused by callers and by factories registered with `setErrorMessage`.

Recommended:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta) {
    super(meta, (meta) => `Example failed: ${meta.id}`);
  }
}

setErrorMessage(ExampleError, (meta) => `Error: ${meta.id}`, "ja");
```

Avoid:

```ts
class ExampleError extends I18nErrorBase<{ id: string }> {
  public constructor(meta: { id: string }) {
    super(meta, (meta) => `Example failed: ${meta.id}`);
  }
}
```

When an error has no metadata, use `I18nErrorBase<undefined>`.

### 3. Take at most one constructor argument

Limit public concrete class constructors to one argument. When receiving both metadata and `ErrorOptions`, define `...Args = ...Meta & ErrorOptions`, destructure into `meta` and the remaining `options`, and pass them to `super(meta, factory, options)`. This avoids reordering arguments and breaking changes when metadata fields are added later, and it composes naturally with `ErrorOptions`.

Recommended:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export type ExampleErrorArgs = ExampleErrorMeta & ErrorOptions;

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(args: ExampleErrorArgs) {
    const { id, ...options } = args;
    super({ id }, (meta) => `Example failed: ${meta.id}`, options);
  }
}
```

Avoid:

```ts
class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta, options?: ErrorOptions) {
    super(meta, (meta) => `Example failed: ${meta.id}`, options);
  }
}
```

For an error without metadata, `(options?: ErrorOptions)` has a single argument and is allowed.

```ts
export class ExampleError extends I18nErrorBase<undefined> {
  public constructor(options?: ErrorOptions) {
    super("Example failed", options);
  }
}
```

### 4. Set the error name on prototype.name in a static block

JavaScript's `Error` does not automatically set a derived class name as `name`. In public concrete error classes, set the class name on `this.prototype.name` in a `static` block so that `error.name`, `toString()`, stack traces, and logs can identify the type of error.

Recommended:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  static {
    this.prototype.name = "ExampleError";
  }

  public constructor(meta: ExampleErrorMeta) {
    super(meta, (meta) => `Example failed: ${meta.id}`);
  }
}
```

Setting it on the prototype in a `static` block applies to every instance of the class and avoids assigning it in the constructor each time. Set each concrete class's own class name.

### 5. Refer to the meta variable in message functions

For both the default message function passed to the constructor and the message functions registered with `setErrorMessage`, do not destructure the parameter. Accept the `meta` argument and read properties from the `meta` variable instead.

Recommended:

```ts
import { I18nErrorBase, setErrorMessage } from "i18n-error-base";

export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta) {
    super(meta, (meta) => `Example failed: ${meta.id}`);
  }
}

setErrorMessage(ExampleError, (meta) => `Error: ${meta.id}`, "ja");
```

Avoid destructuring the parameter to read properties from `meta` directly.

```ts
setErrorMessage(ExampleError, ({ id }) => `Error: ${id}`, "ja");
```

Passing the `meta` variable makes it explicit that the message function receives one metadata argument, matching the `MessageFactory<TMeta>` signature, and makes it easier to see from the body which metadata the function depends on.

## Testing and Verification Checklist

- Switch languages with `setGlobalConfig({ lang })` and verify that `error.message` changes on the same instance.
- Registrations are per class. Verify as needed that registering on a parent class does not affect subclasses and that subclasses require their own registration.
- Verify that unregistered languages fall back to the constructor's default message.
- Verify that calling `setErrorMessage` after instance creation or after the first read of `message` is reflected on the next read of existing instances.
- Verify that changing `meta` causes the current `meta`, including in the default message factory, to be used on the next read.
- Confirm that `error.name` is the concrete class name and that `toString()` and stack traces identify the type of error.
- Confirm that message functions use the `(meta) => ...` form and read properties from the `meta` variable.
- Verify `Error` behavior such as `static prefix`, `cause`, `instanceof`, `toString()`, and `message` enumerability as needed.
