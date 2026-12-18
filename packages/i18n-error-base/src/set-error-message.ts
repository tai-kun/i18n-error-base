import getMessageMap from "./_get-message-map.js";
import I18nErrorBase from "./i18n-error-base.js";

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#i18n-error-base-constructor)
 */
export interface I18nErrorBaseConstructor {
  // oxlint-disable-next-line typescript/no-explicit-any -- 任意の引数シグネチャーを持つ具象派生クラスを受け付ける必要があります。
  new (...args: any[]): I18nErrorBase;
}

function isI18nErrorBaseConstructor(value: unknown): value is I18nErrorBaseConstructor {
  if (typeof value !== "function") {
    return false;
  }
  if (value === I18nErrorBase) {
    return true;
  }

  try {
    if (!("prototype" in value)) {
      return false;
    }

    const prototype: unknown = value.prototype;
    if (prototype === null || (typeof prototype !== "object" && typeof prototype !== "function")) {
      return false;
    }

    return (
      prototype === I18nErrorBase.prototype ||
      Object.prototype.isPrototypeOf.call(I18nErrorBase.prototype, prototype)
    );
  } catch {
    return false;
  }
}

function isIterable(value: unknown): value is Iterable<unknown> {
  if (value === null || (typeof value !== "object" && typeof value !== "function")) {
    return false;
  }

  try {
    if (!(Symbol.iterator in value)) {
      return false;
    }

    return typeof value[Symbol.iterator] === "function";
  } catch {
    return false;
  }
}

function normalizeLangs(lang: unknown): string[] {
  if (typeof lang === "string") {
    return [lang];
  }
  if (!isIterable(lang)) {
    return [];
  }

  const langs: string[] = [];
  try {
    for (const item of lang) {
      if (typeof item === "string") {
        langs.push(item);
      }
    }
  } catch {
    return [];
  }

  return langs;
}

function createFactory(
  message: string | ((meta: never) => string),
): ((meta: never) => string) | undefined {
  switch (typeof message) {
    case "string":
      return () => message;

    case "function":
      return message;

    default:
      return undefined;
  }
}

/**
 * [API Reference](https://tai-kun.github.io/i18n-error-base/api/#set-error-message)
 */
export default function setErrorMessage<TReference extends I18nErrorBaseConstructor>(
  reference: TReference,
  message: string | ((meta: InstanceType<TReference>["meta"]) => string),
  lang: string | Iterable<string>,
): void {
  if (!isI18nErrorBaseConstructor(reference)) {
    return;
  }

  const factory = createFactory(message);
  if (factory === undefined) {
    return;
  }

  const langs = normalizeLangs(lang);
  if (langs.length === 0) {
    return;
  }

  let store: Map<string, (meta: never) => string>;
  try {
    const map = getMessageMap();
    const existing = map.get(reference);
    if (existing === undefined) {
      store = new Map();
      map.set(reference, store);
    } else {
      store = existing;
    }
  } catch {
    return;
  }

  for (const lang of langs) {
    try {
      store.set(lang, factory);
    } catch {
      return;
    }
  }
}
