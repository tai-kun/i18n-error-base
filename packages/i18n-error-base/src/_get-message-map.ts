type MessageResolver = (meta: never) => string;

declare global {
  /**
   * エラーコンストラクターと言語ごとのメッセージマップを保持するグローバルなストレージです。
   */
  var i18n_error_base__message_map: WeakMap<object, Map<string, MessageResolver>> | undefined;
}

const fallbackMessageMap = new WeakMap<object, Map<string, MessageResolver>>();

function isWeakMap(value: unknown): value is WeakMap<object, Map<string, MessageResolver>> {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  try {
    return (
      "get" in value &&
      typeof value.get === "function" &&
      "set" in value &&
      typeof value.set === "function" &&
      "has" in value &&
      typeof value.has === "function" &&
      "delete" in value &&
      typeof value.delete === "function"
    );
  } catch {
    return false;
  }
}

/**
 * エラーコンストラクターと言語ごとのエラーメッセージ作成関数のマップを取得します。
 *
 * @returns エラーコンストラクターと言語ごとのエラーメッセージ作成関数のマップです。
 */
export default function getMessageMap(): WeakMap<object, Map<string, MessageResolver>> {
  try {
    const current: unknown = globalThis.i18n_error_base__message_map;
    if (isWeakMap(current)) {
      return current;
    }

    const created = new WeakMap<object, Map<string, MessageResolver>>();
    globalThis.i18n_error_base__message_map = created;
    return created;
  } catch {
    return fallbackMessageMap;
  }
}
