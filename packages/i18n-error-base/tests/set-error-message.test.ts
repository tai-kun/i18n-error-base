import { setGlobalConfig } from "valibot";
import { test, beforeEach } from "vite-plus/test";

import I18nErrorBase from "../src/i18n-error-base.js";
import setErrorMessage from "../src/set-error-message.js";

beforeEach(() => {
  globalThis.i18n_error_base__message_map = undefined;
  setGlobalConfig({});
});

class TestError extends I18nErrorBase<{ code: string; value: number }> {}

const jaFunc = (): string => "エラー";
const enFunc = (): string => "Error";
const firstFunc = (): string => "first";
const secondFunc = (): string => "second";

function makeInvalid<T>(value: unknown): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時の不正な引数を検証するため意図的に型を偽装します。
  return value as T;
}

test("特定の言語でメッセージ作成関数を登録したとき、登録した関数が正しく保持される", ({
  expect,
}) => {
  // 準備
  const lang = "ja";
  const messageFunc = (meta: TestError["meta"]) => `エラーコード: ${meta.code}`;

  // 実行
  setErrorMessage(TestError, messageFunc, lang);

  // 検証
  const messageMap = globalThis.i18n_error_base__message_map;
  expect(messageMap).toBeDefined();

  const map = messageMap?.get(TestError);
  expect(map).toBeDefined();
  expect(map?.get(lang)).toBe(messageFunc);
});

test("同じエラー型に対して複数の言語を登録したとき、それぞれの言語設定が保持される", ({
  expect,
}) => {
  // 準備
  const jaLang = "ja";
  const enLang = "en";

  // 実行
  setErrorMessage(TestError, jaFunc, jaLang);
  setErrorMessage(TestError, enFunc, enLang);

  // 検証
  const messageMap = globalThis.i18n_error_base__message_map;
  expect(messageMap).toBeDefined();

  const map = messageMap?.get(TestError);
  expect(map?.size).toBe(2);
  expect(map?.get(jaLang)).toBe(jaFunc);
  expect(map?.get(enLang)).toBe(enFunc);
});

test("複数の言語でメッセージを登録できる", ({ expect }) => {
  // 準備
  const lang1 = "ja";
  const lang2 = "ko";
  const lang3 = "zh";
  const messageFunc = (meta: TestError["meta"]) => `エラーコード: ${meta.code}`;

  // 実行
  setErrorMessage(TestError, messageFunc, [lang1, lang2, lang3]);

  // 検証
  const messageMap = globalThis.i18n_error_base__message_map;
  expect(messageMap).toBeDefined();

  const map = messageMap?.get(TestError);
  expect(map).toBeDefined();
  expect(map?.get(lang1)).toBe(messageFunc);
  expect(map?.get(lang2)).toBe(messageFunc);
  expect(map?.get(lang3)).toBe(messageFunc);
});

test("文字列のメッセージを登録したとき、関数に変換されて保持される", ({ expect }) => {
  // 準備
  const text = "something went wrong";

  // 実行
  setErrorMessage(TestError, text, "en");

  // 検証
  const stored = globalThis.i18n_error_base__message_map?.get(TestError)?.get("en");
  const error = new TestError(
    {
      code: "X",
      value: 1,
    },
    "fallback",
  );
  expect(typeof stored).toBe("function");
  expect(error.message).toBe(text);
});

test("既存の言語のメッセージを上書きできる", ({ expect }) => {
  // 準備
  const lang = "ja";

  // 実行
  setErrorMessage(TestError, firstFunc, lang);
  setErrorMessage(TestError, secondFunc, lang);

  // 検証
  const map = globalThis.i18n_error_base__message_map?.get(TestError);
  expect(map?.get(lang)).toBe(secondFunc);
  expect(map?.size).toBe(1);
});

test("TMeta が undefined のサブクラスにメッセージを登録できる", ({ expect }) => {
  // 準備
  class NoMetaError extends I18nErrorBase<undefined> {}

  // 実行
  setErrorMessage(NoMetaError, () => "no meta message", "ja");

  // 検証
  const error = new NoMetaError("fallback");
  setGlobalConfig({ lang: "ja" });
  expect(error.message).toBe("no meta message");
});

test("message 初回読み取り後に登録したメッセージが既存インスタンスの次の読み取りに反映される", ({
  expect,
}) => {
  // 準備
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fallback",
  );
  const firstMessage = error.message;

  // 実行
  setErrorMessage(TestError, ({ code }) => `registered: ${code}`, "en");
  setGlobalConfig({ lang: "en" });
  const secondMessage = error.message;

  // 検証
  expect(firstMessage).toBe("fallback");
  expect(secondMessage).toBe("registered: ERR");
});

test("I18nErrorBase を継承していないクラスは登録できない", ({ expect }) => {
  // 準備
  class NotSubclass {}

  // 実行・検証
  expect(() => {
    // @ts-expect-error I18nErrorBase を継承していないクラスは型エラーになる
    setErrorMessage(NotSubclass, "message", "en");
  }).not.toThrow();
  expect(globalThis.i18n_error_base__message_map?.get(NotSubclass)).toBeUndefined();
});

test("不正な reference や message や lang を渡しても例外を投げない", ({ expect }) => {
  // 準備
  const invalidReference = makeInvalid<never>(null);
  const invalidMessage = makeInvalid<never>(null);
  const invalidLang = makeInvalid<never>(123);

  // 実行・検証
  expect(() => setErrorMessage(invalidReference, "message", "en")).not.toThrow();
  expect(() => setErrorMessage(TestError, invalidMessage, "en")).not.toThrow();
  expect(() => setErrorMessage(TestError, "message", invalidLang)).not.toThrow();
});

test("反復できない lang や反復中に例外を投げる lang を渡しても例外を投げない", ({ expect }) => {
  // 準備
  const nonIterableLang = makeInvalid<never>({ length: 1 });
  const throwingLang = makeInvalid<never>({
    [Symbol.iterator]: () => ({
      next: () => {
        throw new Error("iterator failed");
      },
    }),
  });

  // 実行・検証
  expect(() => setErrorMessage(TestError, "message", nonIterableLang)).not.toThrow();
  expect(() => setErrorMessage(TestError, "message", throwingLang)).not.toThrow();
});

test("lang の反復で文字列以外の値は無視される", ({ expect }) => {
  // 準備
  const langs = makeInvalid<never>([null, "ja", 1]);
  setErrorMessage(TestError, "registered", langs);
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
  expect(message).toBe("registered");
});

test("グローバルなメッセージマップが不正な値でも例外を投げずに復旧する", ({ expect }) => {
  // 準備
  const invalidMap = makeInvalid<never>({});
  globalThis.i18n_error_base__message_map = invalidMap;

  // 実行
  setErrorMessage(TestError, "registered", "en");
  setGlobalConfig({ lang: "en" });
  const error = new TestError(
    {
      code: "ERR",
      value: 0,
    },
    "fallback",
  );

  // 検証
  expect(error.message).toBe("registered");
});

function noop(): void {}
const arrowFn = (): void => {};
function DirectProtoError(): void {}
DirectProtoError.prototype = I18nErrorBase.prototype;
function NullProtoFn(): void {}
NullProtoFn.prototype = null;
function PrimitiveProtoFn(): void {}
PrimitiveProtoFn.prototype = 123;
const fnProto = (): void => {};
Object.setPrototypeOf(fnProto, I18nErrorBase.prototype);
function FnProtoCtor(): void {}
FnProtoCtor.prototype = fnProto;

test("I18nErrorBase 自体や I18nErrorBase.prototype を直接持つコンストラクターにも登録できる", ({
  expect,
}) => {
  // 実行
  setErrorMessage(I18nErrorBase, "base message", "ja");
  setErrorMessage(makeInvalid<never>(DirectProtoError), "direct proto", "ja");

  // 検証
  expect(globalThis.i18n_error_base__message_map?.get(I18nErrorBase)?.get("ja")).toBeTypeOf(
    "function",
  );
  expect(globalThis.i18n_error_base__message_map?.get(DirectProtoError)?.get("ja")).toBeTypeOf(
    "function",
  );
});

test("prototype を持たない関数・不正な prototype・取得時に例外を投げる reference は登録しない", ({
  expect,
}) => {
  // 準備
  const throwingCtor = new Proxy(noop, {
    has: () => {
      throw new Error("has failed");
    },
  });

  // 実行
  setErrorMessage(makeInvalid<never>(null), "msg", "ja");
  setErrorMessage(makeInvalid<never>(arrowFn), "msg", "ja");
  setErrorMessage(makeInvalid<never>(NullProtoFn), "msg", "ja");
  setErrorMessage(makeInvalid<never>(PrimitiveProtoFn), "msg", "ja");
  setErrorMessage(makeInvalid<never>(throwingCtor), "msg", "ja");

  // 検証
  expect(globalThis.i18n_error_base__message_map).toBeUndefined();
});

test("prototype が I18nErrorBase.prototype を継承する関数オブジェクトなら登録できる", ({
  expect,
}) => {
  // 実行
  setErrorMessage(makeInvalid<never>(FnProtoCtor), "fn proto", "ja");

  // 検証
  expect(globalThis.i18n_error_base__message_map?.get(FnProtoCtor)?.get("ja")).toBeTypeOf(
    "function",
  );
});

test("反復可能な関数オブジェクトを lang として受け付ける", ({ expect }) => {
  // 準備
  const iterableFn = Object.assign(() => {}, {
    *[Symbol.iterator]() {
      yield "ja";
    },
  });

  // 実行
  setErrorMessage(TestError, "from fn", iterableFn);

  // 検証
  expect(globalThis.i18n_error_base__message_map?.get(TestError)?.get("ja")).toBeTypeOf("function");
});

test("不正な lang や反復途中で例外を投げる lang ではマップを作成せず登録もしない", ({ expect }) => {
  // 準備
  const nonFunctionIterator = { [Symbol.iterator]: 123 };
  const throwingHasIterable = new Proxy(
    {},
    {
      has: () => {
        throw new Error("has failed");
      },
    },
  );
  const partialThrowingIterable = {
    *[Symbol.iterator]() {
      yield "ja";
      throw new Error("mid-iteration failure");
    },
  };

  // 実行
  setErrorMessage(TestError, "msg", makeInvalid<never>(123));
  setErrorMessage(TestError, "msg", makeInvalid<never>({ length: 1 }));
  setErrorMessage(TestError, "msg", makeInvalid<never>(nonFunctionIterator));
  setErrorMessage(TestError, "msg", makeInvalid<never>(throwingHasIterable));
  setErrorMessage(TestError, "msg", makeInvalid<never>(partialThrowingIterable));
  setErrorMessage(TestError, "msg", []);

  // 検証
  expect(globalThis.i18n_error_base__message_map).toBeUndefined();
});

test("store.set が例外を投げた場合は後続の言語登録を打ち切って例外を投げない", ({ expect }) => {
  // 準備
  let setCalls = 0;
  const brokenStore = {
    set: () => {
      setCalls += 1;
      throw new Error("set failed");
    },
  };
  const customMap = new WeakMap<object, Map<string, (meta: never) => string>>();
  customMap.set(TestError, makeInvalid<Map<string, (meta: never) => string>>(brokenStore));
  globalThis.i18n_error_base__message_map = customMap;

  // 実行
  expect(() => setErrorMessage(TestError, "msg", ["ja", "en"])).not.toThrow();

  // 検証
  expect(setCalls).toBe(1);
});

test("グローバルなメッセージマップのメソッド欠損や Proxy 例外時は新しい WeakMap で復旧する", ({
  expect,
}) => {
  // 準備
  const brokenMaps: unknown[] = [
    {
      get: 1,
      has: noop,
      set: noop,
      delete: noop,
    },
    {
      get: noop,
      has: noop,
      set: 1,
      delete: noop,
    },
    {
      get: noop,
      has: 1,
      set: noop,
      delete: noop,
    },
    {
      get: noop,
      has: noop,
      set: noop,
      delete: 1,
    },
    new Proxy(
      {},
      {
        has: () => {
          throw new Error("has failed");
        },
      },
    ),
  ];

  // 実行・検証
  for (const broken of brokenMaps) {
    globalThis.i18n_error_base__message_map =
      makeInvalid<WeakMap<object, Map<string, (meta: never) => string>>>(broken);
    setErrorMessage(TestError, "recovered", "ja");
    const current = globalThis.i18n_error_base__message_map;
    expect(Object.is(current, broken)).toBe(false);
    expect(current?.get(TestError)?.get("ja")).toBeTypeOf("function");
  }
});
