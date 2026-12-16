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

function getPrefix(ctor: unknown): string | undefined {
  if (typeof ctor === "function" && "prefix" in ctor) {
    const prefix = ctor.prefix;
    if (typeof prefix === "string") {
      return prefix;
    }
  }

  return undefined;
}

function hasCause(options: unknown): options is { readonly cause: unknown } {
  return (
    ((typeof options === "object" && options !== null) || typeof options === "function") &&
    "cause" in options
  );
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
  public meta: TMeta;

  /**
   * @internal
   */
  declare private readonly _i18nErrorBaseBrand: never;

  /**
   * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#constructor)
   */
  public constructor(...params: I18nErrorBaseParams<TMeta>) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 条件型タプル I18nErrorBaseParams<TMeta> は未解決の型パラメーターに対して自動絞り込みできないため明示します。
    const [meta, message, options] = (
      typeof params[0] === "string" || typeof params[0] === "function"
        ? [undefined, ...params]
        : params
    ) as [meta: TMeta, message: string | MessageFactory<TMeta>, options?: ErrorOptions | undefined];

    super("");

    // ES2020 ターゲットでは Error の第 2 引数に依存せず、仕様どおり非列挙の cause プロパティーを定義します。
    if (hasCause(options)) {
      Object.defineProperty(this, "cause", {
        value: options.cause,
        writable: true,
        enumerable: false,
        configurable: true,
      });
    }

    this.meta = meta;

    Object.defineProperty(this, "message", {
      get: () => {
        const { lang = "en" } = getGlobalConfig();
        const factory = getMessageMap().get(this.constructor)?.get(lang);
        const resolvedMessage =
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同一コンストラクターに紐づく登録済みファクトリーは TMeta を受け取ります。
          factory?.(this.meta as never) ??
          (typeof message === "function" ? message(this.meta) : message);

        const prefix = getPrefix(this.constructor);

        return prefix !== undefined && prefix !== ""
          ? `${prefix}${String(resolvedMessage)}`
          : String(resolvedMessage);
      },
      enumerable: true,
    });
  }
}
