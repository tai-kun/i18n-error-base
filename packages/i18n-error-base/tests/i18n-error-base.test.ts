import { setGlobalConfig } from "valibot";
import { test, beforeEach } from "vite-plus/test";

import I18nErrorBase from "../src/i18n-error-base.js";
import type { ErrorOptions } from "../src/i18n-error-base.js";
import setErrorMessage from "../src/set-error-message.js";

beforeEach(() => {
  globalThis.i18n_error_base__message_map = undefined;
  setGlobalConfig({});
});

class TestError extends I18nErrorBase<{ code: string; value: number }> {}

function makeOptions(value: unknown): ErrorOptions {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時の不正な ErrorOptions を検証するため意図的に型を偽装します。
  return value as ErrorOptions;
}

const noCauseFunction = () => undefined;

function makeMessage(value: unknown): string {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時の不正なメッセージを検証するため意図的に型を偽装します。
  return value as never;
}

test("インスタンス化したとき、渡したメタデータが保持されている", ({ expect }) => {
  // 準備
  const meta = {
    code: "ERR_001",
    value: 100,
  };

  // 実行
  const error = new TestError(meta, "message");

  // 検証
  expect(error.meta).toStrictEqual(meta);
});

test("cause を含むオプションを渡したとき、 cause プロパティに原因が保持される", ({ expect }) => {
  // 準備
  const cause = new Error("Original Error");
  const options: ErrorOptions = { cause };

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    options,
  );

  // 検証
  expect("cause" in error ? error.cause : undefined).toBe(cause);
});

test("message プロパティにアクセスしたとき、コンストラクターに渡した文字列が取得できる", ({
  expect,
}) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "an error occurred",
  );

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("an error occurred");
});

test("message を関数で渡したとき、 meta がその関数に渡される", ({ expect }) => {
  // 準備
  const meta = {
    code: "ERR_001",
    value: 42,
  };
  const error = new TestError(meta, (m) => `[${m.code}] value is ${m.value}`);

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("[ERR_001] value is 42");
});

test("Error および I18nErrorBase のインスタンスである", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
  );

  // 実行・検証
  expect(error).toBeInstanceOf(Error);
  expect(error).toBeInstanceOf(I18nErrorBase);
  expect(error).toBeInstanceOf(TestError);
});

test("prefix が設定されていないとき、メッセージに接頭辞が付かない", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "something went wrong",
  );

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("something went wrong");
});

test("prefix が設定されているとき、メッセージの先頭に接頭辞が付く", ({ expect }) => {
  // 準備
  class PrefixedError extends I18nErrorBase<{ code: string }> {
    static {
      this.prefix = "[PrefixedError] ";
    }
  }
  const error = new PrefixedError({ code: "ERR" }, "something went wrong");

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("[PrefixedError] something went wrong");
});

test("prefix と setErrorMessage の両方が設定されているとき、 prefix が先頭に付く", ({ expect }) => {
  // 準備
  class PrefixedError extends I18nErrorBase<{ code: string }> {
    static {
      this.prefix = "[ERROR] ";
    }
  }
  setErrorMessage(PrefixedError, ({ code }) => `code is ${code}`, "ja");
  const error = new PrefixedError({ code: "ERR" }, "fallback");

  // 実行
  setGlobalConfig({ lang: "ja" });
  const jaMessage = error.message;
  setGlobalConfig({ lang: "en" });
  const enMessage = error.message;

  // 検証
  expect(jaMessage).toBe("[ERROR] code is ERR");
  expect(enMessage).toBe("[ERROR] fallback");
});

test("TMeta が undefined のサブクラスでは meta を省略できる", ({ expect }) => {
  // 準備
  class NoMetaError extends I18nErrorBase<undefined> {}

  // 実行
  const error = new NoMetaError("no meta");

  // 検証
  expect(error.meta).toBeUndefined();
  expect(error.message).toBe("no meta");
});

test("TMeta が undefined のサブクラスで meta を省略し関数メッセージを渡せる", ({ expect }) => {
  // 準備
  class NoMetaError extends I18nErrorBase<undefined> {}

  // 実行
  const error = new NoMetaError(() => "no meta factory");

  // 検証
  expect(error.meta).toBeUndefined();
  expect(error.message).toBe("no meta factory");
});

test("message プロパティーは列挙可能である", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "enumerable",
  );

  // 実行
  const keys = Object.keys(error);
  const isEnumerable = Object.prototype.propertyIsEnumerable.call(error, "message");

  // 検証
  expect(keys).toContain("message");
  expect(isEnumerable).toBe(true);
});

test("toString の結果にメッセージが含まれる", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "test message",
  );

  // 実行
  const text = error.toString();

  // 検証
  expect(text).toMatch(/: test message$/);
});

test("メッセージファクトリーが空文字を返すとき message は空文字になる", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    () => "",
  );

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("");
});

test("TMeta がユニオン型のとき meta 省略形と undefined 明示形と通常形でインスタンス化できる", ({
  expect,
}) => {
  // 準備
  class UnionMetaError extends I18nErrorBase<{ code: string } | undefined> {}
  const meta = { code: "ERR" };

  // 実行
  const omitted = new UnionMetaError("message");
  const explicit = new UnionMetaError(undefined, "message");
  const withMeta = new UnionMetaError(
    meta,
    (m: { code: string } | undefined) => `${m?.code ?? "none"}: message`,
  );

  // 検証
  expect(omitted.meta).toBeUndefined();
  expect(omitted.message).toBe("message");
  expect(explicit.meta).toBeUndefined();
  expect(explicit.message).toBe("message");
  expect(withMeta.meta).toBe(meta);
  expect(withMeta.message).toBe("ERR: message");
});

test("既定の型引数を持つサブクラスでは meta を省略できる", ({ expect }) => {
  // 準備
  class DefaultMetaError extends I18nErrorBase {}
  const meta = { code: "ERR" };

  // 実行
  const omitted = new DefaultMetaError("message");
  const withMeta = new DefaultMetaError(meta, "with meta");

  // 検証
  expect(omitted.meta).toBeUndefined();
  expect(omitted.message).toBe("message");
  expect(withMeta.meta).toBe(meta);
  expect(withMeta.message).toBe("with meta");
});

test("既定関数メッセージは初回読み取り前に差し替えた meta を反映する", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    (meta) => `${meta.code}:${meta.value}`,
  );
  const replacement = {
    code: "NEW",
    value: 1,
  };

  // 実行
  error.meta = replacement;
  const message = error.message;

  // 検証
  expect(message).toBe("NEW:1");
});

test("既定関数メッセージは初回読み取り後に差し替えた meta を反映する", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    (meta) => `${meta.code}:${meta.value}`,
  );
  const firstMessage = error.message;

  // 実行
  error.meta = {
    code: "NEW",
    value: 1,
  };
  const secondMessage = error.message;

  // 検証
  expect(firstMessage).toBe("ERR:0");
  expect(secondMessage).toBe("NEW:1");
});

test("既定関数メッセージは meta のインプレース変異を反映する", ({ expect }) => {
  // 準備
  const meta = {
    code: "ERR",
    value: 0,
  };
  const error = new TestError(meta, (m) => `${m.code}:${m.value}`);

  // 実行
  const before = error.message;
  meta.code = "MUTATED";
  meta.value = 9;
  const after = error.message;

  // 検証
  expect(before).toBe("ERR:0");
  expect(after).toBe("MUTATED:9");
});

test("既定文字列メッセージは初回読み取り後に meta を差し替えても維持される", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fixed message",
  );
  const firstMessage = error.message;

  // 実行
  error.meta = {
    code: "NEW",
    value: 1,
  };
  const secondMessage = error.message;

  // 検証
  expect(firstMessage).toBe("fixed message");
  expect(secondMessage).toBe("fixed message");
});

test("ErrorOptions が null またはプリミティブのとき例外にせず cause を定義しない", ({ expect }) => {
  // 準備
  const invalidOptions = [null, 0, "str", true, Symbol("s"), 1n];
  const meta = {
    code: "ERR",
    value: 0,
  };

  // 実行・検証
  for (const options of invalidOptions) {
    const error = new TestError(meta, "message", makeOptions(options));
    expect("cause" in error).toBe(false);
  }
});

test("cause が undefined のオプションを渡したとき own の cause プロパティーが定義される", ({
  expect,
}) => {
  // 準備
  const options: ErrorOptions = { cause: undefined };

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    options,
  );

  // 検証
  expect(Object.getOwnPropertyDescriptor(error, "cause")).toBeDefined();
  expect("cause" in error ? error.cause : undefined).toBeUndefined();
});

test("cause を持たないオプションオブジェクトでは cause を定義しない", ({ expect }) => {
  // 準備
  const options: ErrorOptions = {};

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    options,
  );

  // 検証
  expect(Object.getOwnPropertyDescriptor(error, "cause")).toBeUndefined();
  expect("cause" in error).toBe(false);
});

test("関数オブジェクトの cause が採用される", ({ expect }) => {
  // 準備
  const cause = { detail: "function cause" };
  const options = Object.assign(() => undefined, { cause });

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    makeOptions(options),
  );

  // 検証
  expect("cause" in error ? error.cause : undefined).toBe(cause);
});

test("cause を持たない関数オブジェクトは無視される", ({ expect }) => {
  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    makeOptions(noCauseFunction),
  );

  // 検証
  expect("cause" in error).toBe(false);
});

test("プロトタイプから継承した cause が採用される", ({ expect }) => {
  // 準備
  const cause = new Error("inherited cause");
  const options = makeOptions(Object.create({ cause }));

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    options,
  );

  // 検証
  expect("cause" in error ? error.cause : undefined).toBe(cause);
});

test("prefix の getter は message 1 回の読み取りで 1 回だけ評価される", ({ expect }) => {
  // 準備
  let readCount = 0;
  class PrefixGetterError extends I18nErrorBase<{ code: string }> {}
  Object.defineProperty(PrefixGetterError, "prefix", {
    get: () => {
      readCount += 1;
      return "[GET] ";
    },
    configurable: true,
  });
  const error = new PrefixGetterError({ code: "ERR" }, "message");

  // 実行
  const { message } = error;

  // 検証
  expect(message).toBe("[GET] message");
  expect(readCount).toBe(1);
});

test("継承された static prefix と空文字の prefix と非文字列の prefix が扱われる", ({ expect }) => {
  // 準備
  class BasePrefixedError extends I18nErrorBase<{ code: string }> {
    static {
      this.prefix = "[BASE] ";
    }
  }
  class InheritedPrefixError extends BasePrefixedError {}
  class EmptyPrefixError extends I18nErrorBase<{ code: string }> {
    static {
      this.prefix = "";
    }
  }
  const InheritedPrefixErrorWithNumber = class extends I18nErrorBase<{ code: string }> {};
  Object.defineProperty(InheritedPrefixErrorWithNumber, "prefix", {
    value: 123,
    configurable: true,
  });

  // 実行
  const inherited = new InheritedPrefixError({ code: "ERR" }, "message");
  const empty = new EmptyPrefixError({ code: "ERR" }, "message");
  const nonString = new InheritedPrefixErrorWithNumber({ code: "ERR" }, "message");

  // 検証
  expect(inherited.message).toBe("[BASE] message");
  expect(empty.message).toBe("message");
  expect(nonString.message).toBe("message");
});

test("引数を省略してインスタンス化しても例外を投げずメッセージは空文字になる", ({ expect }) => {
  // 準備
  class NoArgsError extends I18nErrorBase {}

  // 実行
  // @ts-expect-error 実行時の不正な引数を検証するため引数なしで呼び出します。
  const error = new NoArgsError();

  // 検証
  expect(error.message).toBe("");
});

test("文字列に変換できないメッセージを渡しても例外を投げず空文字になる", ({ expect }) => {
  // 準備
  const invalidMessage: unknown = Object.create(null);

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    makeMessage(invalidMessage),
  );

  // 検証
  expect(error.message).toBe("");
});

test("既定メッセージ関数が例外を投げても message は例外を投げず空文字を返す", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    () => {
      throw new Error("message factory failed");
    },
  );

  // 実行
  const message = error.message;

  // 検証
  expect(message).toBe("");
});

test("登録済みメッセージ関数が例外を投げても既定メッセージにフォールバックする", ({ expect }) => {
  // 準備
  setErrorMessage(
    TestError,
    () => {
      throw new Error("registered factory failed");
    },
    "ja",
  );
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fallback",
  );

  // 実行
  setGlobalConfig({ lang: "ja" });
  const message = error.message;

  // 検証
  expect(message).toBe("fallback");
});

test("登録済みメッセージ関数が文字列に変換できない値を返しても既定メッセージにフォールバックする", ({
  expect,
}) => {
  // 準備
  const invalidMessage = {
    toString: () => {
      throw new Error("conversion failed");
    },
  };
  setErrorMessage(TestError, () => makeMessage(invalidMessage), "ja");
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fallback",
  );

  // 実行
  setGlobalConfig({ lang: "ja" });
  const message = error.message;

  // 検証
  expect(message).toBe("fallback");
});

test("meta の取得が例外を投げても message は例外を投げず空文字を返す", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    (meta) => meta.code,
  );
  Object.defineProperty(error, "meta", {
    get: () => {
      throw new Error("meta getter failed");
    },
    configurable: true,
  });

  // 実行
  const message = error.message;

  // 検証
  expect(message).toBe("");
});

test("constructor の取得が例外を投げても message は例外を投げない", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fixed",
  );
  Object.defineProperty(error, "constructor", {
    get: () => {
      throw new Error("constructor getter failed");
    },
    configurable: true,
  });

  // 実行
  const message = error.message;

  // 検証
  expect(message).toBe("fixed");
});

test("prefix の getter が例外を投げても message は例外を投げない", ({ expect }) => {
  // 準備
  class ThrowingPrefixError extends I18nErrorBase<{ code: string }> {}
  Object.defineProperty(ThrowingPrefixError, "prefix", {
    get: () => {
      throw new Error("prefix getter failed");
    },
    configurable: true,
  });
  const error = new ThrowingPrefixError({ code: "ERR" }, "message");

  // 実行
  const message = error.message;

  // 検証
  expect(message).toBe("message");
});

test("message getter をインスタンスでない this で呼び出しても例外を投げない", ({ expect }) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
  );
  const getter = Object.getOwnPropertyDescriptor(error, "message")?.get;

  // 実行・検証
  expect(getter).toBeDefined();
  expect(() => {
    getter?.call(null);
  }).not.toThrow();
  expect(() => {
    getter?.call({});
  }).not.toThrow();
});

test("cause の取得が例外を投げるオプションを渡しても例外を投げず cause を定義しない", ({
  expect,
}) => {
  // 準備
  const options = new Proxy(
    {},
    {
      get: () => {
        throw new Error("cause getter failed");
      },
      has: () => true,
    },
  );

  // 実行
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "message",
    makeOptions(options),
  );

  // 検証
  expect(error.message).toBe("message");
  expect("cause" in error).toBe(false);
});

function makeInvalidValue<T>(value: unknown): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時の不正な戻り値やマップ値を検証します。
  return value as T;
}

test("meta を省略した 2 引数形式で options.cause を渡すと cause が設定される", ({ expect }) => {
  // 準備
  class NoMetaError extends I18nErrorBase<undefined> {}
  const cause = new Error("root cause");

  // 実行
  const error = new NoMetaError("fallback", { cause });

  // 検証
  expect(error.meta).toBeUndefined();
  expect(Object.getOwnPropertyDescriptor(error, "cause")?.value).toBe(cause);
  expect(error.message).toBe("fallback");
});

test("cause と meta のプロパティ記述子が仕様通りに定義される", ({ expect }) => {
  // 準備
  const cause = new Error("root cause");
  const meta = {
    code: "ERR",
    value: 1,
  };

  // 実行
  const error = new TestError(meta, "message", { cause });

  // 検証
  expect(Object.getOwnPropertyDescriptor(error, "cause")).toEqual({
    value: cause,
    writable: true,
    enumerable: false,
    configurable: true,
  });
  expect(Object.getOwnPropertyDescriptor(error, "meta")).toEqual({
    value: meta,
    writable: true,
    enumerable: true,
    configurable: true,
  });
});

test("options が null・プリミティブ・has が例外を投げる Proxy・cause 付き関数の場合を適切に扱う", ({
  expect,
}) => {
  // 準備
  const fnOptions = Object.assign(() => {}, { cause: "fn-cause" });
  const throwingHasOptions = new Proxy(
    {},
    {
      has: () => {
        throw new Error("has failed");
      },
    },
  );

  // 実行
  const fromNull = new TestError(
    {
      code: "A",
      value: 1,
    },
    "m",
    makeOptions(null),
  );
  const fromPrimitive = new TestError(
    {
      code: "A",
      value: 1,
    },
    "m",
    makeOptions(123),
  );
  const fromThrowingHas = new TestError(
    {
      code: "A",
      value: 1,
    },
    "m",
    makeOptions(throwingHasOptions),
  );
  const fromFn = new TestError(
    {
      code: "A",
      value: 1,
    },
    "m",
    makeOptions(fnOptions),
  );

  // 検証
  expect("cause" in fromNull).toBe(false);
  expect("cause" in fromPrimitive).toBe(false);
  expect("cause" in fromThrowingHas).toBe(false);
  expect(Object.getOwnPropertyDescriptor(fromFn, "cause")?.value).toBe("fn-cause");
});

test("登録メッセージ関数が null・undefined・非文字列を返したときのフォールバックと文字列化", ({
  expect,
}) => {
  // 準備
  class NullMsgError extends I18nErrorBase<undefined> {}
  class UndefinedMsgError extends I18nErrorBase<undefined> {}
  class NumberMsgError extends I18nErrorBase<undefined> {}
  class NonCallableEntryError extends I18nErrorBase<undefined> {}

  setErrorMessage(
    NullMsgError,
    makeInvalidValue<() => string>(() => null),
    "ja",
  );
  setErrorMessage(
    UndefinedMsgError,
    makeInvalidValue<() => string>(() => undefined),
    "ja",
  );
  setErrorMessage(
    NumberMsgError,
    makeInvalidValue<() => string>(() => 404),
    "ja",
  );
  const map = globalThis.i18n_error_base__message_map;
  map?.set(
    NonCallableEntryError,
    new Map([["ja", makeInvalidValue<(meta: never) => string>(123)]]),
  );

  // 実行
  setGlobalConfig({ lang: "ja" });

  // 検証
  expect(new NullMsgError("fallback-null").message).toBe("fallback-null");
  expect(new UndefinedMsgError("fallback-undef").message).toBe("fallback-undef");
  expect(new NumberMsgError("fallback-num").message).toBe("404");
  expect(new NonCallableEntryError("fallback-noncallable").message).toBe("fallback-noncallable");
});
