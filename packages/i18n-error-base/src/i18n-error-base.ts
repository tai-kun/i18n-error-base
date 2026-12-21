import { getGlobalConfig } from "valibot";

import getMessageMap from "./_get-message-map.js";

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#error-options)
 */
export type ErrorOptions =
  ConstructorParameters<typeof Error> extends [message?: unknown]
    ? { readonly cause?: unknown }
    : ConstructorParameters<typeof Error> extends [
          message?: unknown,
          options?: (infer TOptions) | undefined,
        ]
      ? TOptions
      : { readonly cause?: unknown };

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#error-meta)
 */
// oxlint-disable-next-line quality/no-unsafe-dictionary-type -- 公開 API の互換性維持のため既存の ErrorMeta 型を維持します。
export type ErrorMeta = {
  readonly [prop: string]: unknown;
};

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#message-factory)
 */
export interface MessageFactory<TMeta extends ErrorMeta | undefined = ErrorMeta | undefined> {
  (meta: TMeta): string;
}

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#i18n-error-base-params)
 */
// oxlint-disable-next-line quality/no-unsafe-dictionary-type -- 公開 API の互換性維持のため既存の ErrorMeta 型を既定型引数に維持します。
export type I18nErrorBaseParams<TMeta extends ErrorMeta | undefined = ErrorMeta | undefined> =
  TMeta extends undefined
    ? | [message: string | MessageFactory<TMeta>, options?: ErrorOptions | undefined]
      | [
          meta: undefined,
          message: string | MessageFactory<TMeta>,
          options?: ErrorOptions | undefined,
        ]
    : [meta: TMeta, message: string | MessageFactory<TMeta>, options?: ErrorOptions | undefined];

type MessageFactoryResult = {
  readonly ok: boolean;
  readonly value: unknown;
};

function isObjectLike(value: unknown): value is object {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function getPrefix(ctor: unknown): string | undefined {
  if (typeof ctor !== "function") {
    return undefined;
  }

  try {
    if (!("prefix" in ctor)) {
      return undefined;
    }

    const prefix = ctor.prefix;
    return typeof prefix === "string" ? prefix : undefined;
  } catch {
    return undefined;
  }
}

function isOptionsWithCause(options: unknown): options is { readonly cause: unknown } {
  if (!isObjectLike(options)) {
    return false;
  }

  try {
    return "cause" in options;
  } catch {
    return false;
  }
}

function defineCause(target: object, options: unknown): void {
  if (!isOptionsWithCause(options)) {
    return;
  }

  try {
    Object.defineProperty(target, "cause", {
      value: options.cause,
      writable: true,
      enumerable: false,
      configurable: true,
    });
  } catch {
    return;
  }
}

function defineDataProperty(target: object, key: string, value: unknown): void {
  try {
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } catch {
    return;
  }
}

function defineMessageGetter(target: object, get: () => string): void {
  try {
    Object.defineProperty(target, "message", {
      get,
      enumerable: true,
    });
  } catch {
    return;
  }
}

function getLang(): string {
  try {
    const config: unknown = getGlobalConfig();
    if (isObjectLike(config) && "lang" in config) {
      const lang = config.lang;
      if (typeof lang === "string") {
        return lang;
      }
    }

    return "en";
  } catch {
    return "en";
  }
}

interface MessageStringResult {
  readonly ok: boolean;
  readonly value: string;
}

function tryToMessageString(value: unknown): MessageStringResult {
  switch (typeof value) {
    case "string":
      return {
        ok: true,
        value,
      };

    case "undefined":
      return {
        ok: true,
        value: "",
      };

    default:
      try {
        return {
          ok: true,
          value: String(value),
        };
      } catch {
        return {
          ok: false,
          value: "",
        };
      }
  }
}

function toMessageString(value: unknown): string {
  return tryToMessageString(value).value;
}

function isCallable(value: unknown): value is (meta: unknown) => string {
  return typeof value === "function";
}

function invokeFactory(factory: unknown, meta: unknown): MessageFactoryResult {
  if (!isCallable(factory)) {
    return {
      ok: false,
      value: undefined,
    };
  }

  try {
    return {
      ok: true,
      value: factory(meta),
    };
  } catch {
    return {
      ok: false,
      value: undefined,
    };
  }
}

function resolveDefaultMessage(message: unknown, meta: unknown): string {
  if (!isCallable(message)) {
    return toMessageString(message);
  }

  const result = invokeFactory(message, meta);
  return result.ok ? toMessageString(result.value) : "";
}

/**
 * [Document](https://tai-kun.github.io/i18n-error-base/)
 *
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#i18n-error-base)
 */
export default class I18nErrorBase<
  TMeta extends ErrorMeta | undefined = ErrorMeta | undefined,
> extends Error {
  /**
   * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#static-props)
   */
  public static prefix?: string;

  /**
   * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#instance-props)
   */
  public override readonly message!: string;

  /**
   * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#instance-props)
   */
  public meta!: TMeta;

  /**
   * @internal
   */
  // oxlint-disable-next-line no-unused-private-class-members -- 公称型ブランド用フィールドのため参照不要です。
  declare private readonly _i18nErrorBaseBrand: never;

  /**
   * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#constructor)
   */
  public constructor(...params: I18nErrorBaseParams<TMeta>) {
    const paramList: readonly unknown[] = params;
    const [first, second, third] = paramList;
    const hasOmittedMeta = typeof first === "string" || typeof first === "function";
    const meta: unknown = hasOmittedMeta ? undefined : first;
    const message: unknown = hasOmittedMeta ? first : second;
    const options: unknown = hasOmittedMeta ? second : third;

    super("");

    const ErrorConstructor = new.target;

    defineCause(this, options);
    defineDataProperty(this, "meta", meta);
    defineMessageGetter(this, () => {
      const lang = getLang();
      let factory: unknown;

      try {
        const store = getMessageMap().get(ErrorConstructor);
        if (store !== undefined) {
          factory = store.get(lang);
        }
      } catch {
        factory = undefined;
      }

      let currentMeta: unknown;
      try {
        currentMeta = this.meta;
      } catch {
        currentMeta = undefined;
      }

      let resolvedMessage: string;
      if (factory !== undefined) {
        const result = invokeFactory(factory, currentMeta);
        if (result.ok && result.value !== null && result.value !== undefined) {
          const stringResult = tryToMessageString(result.value);
          resolvedMessage = stringResult.ok
            ? stringResult.value
            : resolveDefaultMessage(message, currentMeta);
        } else {
          resolvedMessage = resolveDefaultMessage(message, currentMeta);
        }
      } else {
        resolvedMessage = resolveDefaultMessage(message, currentMeta);
      }

      const prefix = getPrefix(ErrorConstructor);

      return prefix !== undefined && prefix !== ""
        ? `${prefix}${resolvedMessage}`
        : resolvedMessage;
    });
  }
}
