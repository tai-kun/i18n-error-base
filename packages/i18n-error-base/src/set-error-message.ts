import getMessageMap from "./_get-message-map.js";
import type { default as I18nErrorBase } from "./i18n-error-base.js";

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#i18n-error-base-constructor)
 */
export interface I18nErrorBaseConstructor {
  new (...args: never[]): I18nErrorBase;
}

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#set-error-message)
 */
export default function setErrorMessage<TReference extends I18nErrorBaseConstructor>(
  reference: TReference,
  message: string | ((meta: InstanceType<TReference>["meta"]) => string),
  lang: string | Iterable<string>,
): void {
  const map = getMessageMap();
  let store = map.get(reference);
  if (store === undefined) {
    store = new Map();
    map.set(reference, store);
  }

  const factory: (meta: never) => string = typeof message === "function" ? message : () => message;

  if (typeof lang === "string") {
    store.set(lang, factory);
  } else {
    for (const item of lang) {
      store.set(item, factory);
    }
  }
}
