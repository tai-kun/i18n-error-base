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
