---
name: i18n-error-base
description: "i18n-error-base で Valibot の言語設定と連動する Error クラスを定義・翻訳・改善するときに使います。I18nErrorBase の継承、setErrorMessage による言語別メッセージ登録、メッセージ解決の仕様、設計のベストプラクティス、テストの検証方法を提供します。"
---

# i18n-error-base

## 概要

`i18n-error-base` は、Valibot の `setGlobalConfig({ lang })` と連動し、`message` を読み取り時に動的に解決する `Error` の基底クラス `I18nErrorBase` を提供します。`lang` が未設定のときは `"en"` として扱います。

公開する具象エラークラスは `I18nErrorBase` を継承して定義し、言語ごとのメッセージは `setErrorMessage` で登録します。

## インストール

```sh
npm i i18n-error-base
```

`valibot` は peer 依存ではなく通常の依存パッケージとして自動的にインストールされます。対応範囲は `>=0.28.0 <2.0.0` です。`valibot` はバンドルされないため、呼び出し側の環境にもインストールされます。

## 基本的な使い方

```ts
import { setGlobalConfig } from "valibot";
import { I18nErrorBase, setErrorMessage } from "i18n-error-base";
import type { ErrorOptions } from "i18n-error-base";

export type NotFoundErrorMeta = {
  readonly resource: string;
};

export type NotFoundErrorArgs = NotFoundErrorMeta & ErrorOptions;

export class NotFoundError extends I18nErrorBase<NotFoundErrorMeta> {
  public constructor(args: NotFoundErrorArgs) {
    const { resource, ...options } = args;
    super({ resource }, ({ resource }) => `Resource not found: ${resource}`, options);
  }
}

setErrorMessage(NotFoundError, ({ resource }) => `リソースが見つかりません: ${resource}`, "ja");
setErrorMessage(NotFoundError, ({ resource }) => `Resource not found: ${resource}`, "en");

const error = new NotFoundError({ resource: "user" });

setGlobalConfig({ lang: "ja" });
console.log(error.message);

setGlobalConfig({ lang: "en" });
console.log(error.message);

setGlobalConfig({ lang: "fr" });
console.log(error.message);
```

上記の `error.message` は、`ja` では登録済みの日本語メッセージ、`en` では登録済みの英語メッセージ、未登録の `fr` ではコンストラクターに渡した既定メッセージ `Resource not found: user` を返します。`cause` を渡す場合は `new NotFoundError({ resource: "user", cause })` のように `ErrorOptions` として指定できます。

## メッセージ解決の仕様

`message` は読むたびに、現在の `lang` と `setErrorMessage` の登録内容を参照します。

1. `getGlobalConfig()` から `lang` を取得します。未設定なら `"en"` です。
2. そのクラスと `lang` の組み合わせで登録されたファクトリーがあれば、現在の `this.meta` を渡して実行した結果を使います。
3. 登録がなければ、コンストラクターの既定メッセージを使います。既定メッセージがファクトリーの場合は、次回の読み取り時に現在の `this.meta` を受け取ります。
4. `static prefix` が設定されていれば、解決後のメッセージの先頭に付けます。

- 登録はインスタンス生成後や `message` の初回読み取り後に行っても、既存インスタンスの次回以降の読み取りに反映されます。
- `meta` は公開プロパティーで、書き換え可能です。書き換えた内容は次回の読み取りから反映されます。
- `static prefix` は空文字なら無視されます。サブクラスに継承されます。
- `cause` は `ErrorOptions` として渡せます。
- `message` は列挙可能です。`instanceof Error`、`instanceof I18nErrorBase`、`instanceof <具象クラス>` はすべて成立します。
- `toString()` は解決後のメッセージを含みます。

```ts
class PrefixedError extends I18nErrorBase<{ readonly code: string }> {
  static {
    this.prefix = "[ERROR] ";
  }
}

setErrorMessage(PrefixedError, ({ code }) => `コード: ${code}`, "ja");
const error = new PrefixedError({ code: "ERR" }, "既定メッセージ");

setGlobalConfig({ lang: "ja" });
console.log(error.message);

setGlobalConfig({ lang: "en" });
console.log(error.message);
```

この例では `ja` で `[ERROR] コード: ERR`、`en` で `[ERROR] 既定メッセージ` になります。

## `setErrorMessage` の仕様

```ts
function setErrorMessage<TReference extends I18nErrorBaseConstructor>(
  reference: TReference,
  message: string | ((meta: InstanceType<TReference>["meta"]) => string),
  lang: string | Iterable<string>,
): void;
```

- 登録はクラスごとに管理されます。親クラスへの登録は子クラスに継承されません。継承関係ではなく、登録時と参照時のコンストラクターが一致したときだけ使われます。
- `message` には文字列または `(meta) => string` のファクトリーを指定できます。ファクトリーの `meta` の型は対象クラスから推論されます。
- `lang` には単一の言語コード、または配列などのイテラブルを指定できます。
- 同じクラス・同じ言語へ再登録すると上書きされます。
- 言語コードは正規化しません。`"en"` と `"en-US"` は別のキーとして扱われるため、必要なコードを明示的に登録してください。フォールバックチェーンもありません。

```ts
setErrorMessage(PrefixedError, ({ code }) => `コード: ${code}`, ["ja", "ja-JP"]);
setErrorMessage(PrefixedError, "An error occurred", ["en", "en-US"]);
```

## 型とコンストラクター

`I18nErrorBase<TMeta extends ErrorMeta | undefined>` の型引数 `TMeta` には、メタデータの型か `undefined` を指定します。`ErrorMeta` は読み取り専用の任意プロパティーを持つ型です。

```ts
type ErrorMeta = {
  readonly [prop: string]: unknown;
};
```

コンストラクターは `meta`、メッセージ（文字列または `MessageFactory<TMeta>`）、省略可能な `ErrorOptions` を受け取ります。`TMeta` が `undefined` を含まない場合は `meta` が必須です。

```ts
new MyError(meta, message, options?)
```

`TMeta` が `undefined` を含む場合は `meta` を省略できます。メタデータなしのエラーには `I18nErrorBase<undefined>` を使います。

```ts
class NoMetaError extends I18nErrorBase<undefined> {}

const a = new NoMetaError("no meta");
const b = new NoMetaError(undefined, "no meta", { cause: new Error("原因") });
```

`setErrorMessage` の第 1 引数には `I18nErrorBaseConstructor` が使われます。任意の引数シグネチャーを持つ派生クラスを受け付け、`I18nErrorBase` を継承しないクラスは型エラーになります。

```ts
interface I18nErrorBaseConstructor {
  new (...args: any[]): I18nErrorBase;
}
```

## ベストプラクティス

### 1. 公開する具象クラスはメッセージをコンストラクター引数で受け取らない

`message` は読み取り時に `lang` と `setErrorMessage` の登録内容から解決されます。公開する具象エラークラスがメッセージ文字列やメッセージファクトリーを引数に取ると、呼び出し側が文言を固定してしまい、言語切り替えや登録済みメッセージと一貫しなくなります。

既定メッセージはクラス内で固定し、翻訳や上書きは `setErrorMessage` で行ってください。

推奨:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta) {
    super(meta, ({ id }) => `Example failed: ${id}`);
  }
}
```

避けるべき例:

```ts
export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta, message: string) {
    super(meta, message);
  }
}
```

`I18nErrorBase` 基底クラス自身のコンストラクターは、未登録言語用の既定メッセージを `message` 引数として受け取ります。この指針は基底クラスの API 仕様ではなく、公開する具象クラスの設計に関するものです。

### 2. メタデータは名前付きの読み取り専用型を定義して export する

メタデータを持つときは、匿名のインライン型ではなく名前付きの読み取り専用型（`export type ...Meta`）を定義し、`I18nErrorBase<...Meta>` に渡して公開 API として export してください。呼び出し側や `setErrorMessage` のファクトリーから再利用できます。

推奨:

```ts
export type ExampleErrorMeta = {
  readonly id: string;
};

export class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta) {
    super(meta, ({ id }) => `Example failed: ${id}`);
  }
}

setErrorMessage(ExampleError, (meta) => `エラー: ${meta.id}`, "ja");
```

避けるべき例:

```ts
class ExampleError extends I18nErrorBase<{ id: string }> {
  public constructor(meta: { id: string }) {
    super(meta, ({ id }) => `Example failed: ${id}`);
  }
}
```

メタデータを持たない場合は `I18nErrorBase<undefined>` を使います。

### 3. コンストラクター引数は最大 1 つにする

公開する具象クラスのコンストラクター引数は 1 つまでにしてください。メタデータと `ErrorOptions` の両方を受ける場合は `...Args = ...Meta & ErrorOptions` を定義し、分割代入で `meta` と残りの `options` に分けて `super(meta, factory, options)` に渡します。将来メタデータへ項目を追加しても引数の順番が変わらず、`ErrorOptions` とも自然に合成できます。

推奨:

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

避けるべき例:

```ts
class ExampleError extends I18nErrorBase<ExampleErrorMeta> {
  public constructor(meta: ExampleErrorMeta, options?: ErrorOptions) {
    super(meta, ({ id }) => `Example failed: ${id}`, options);
  }
}
```

メタデータを持たないエラーの `(options?: ErrorOptions)` は 1 引数なので許容されます。

```ts
export class ExampleError extends I18nErrorBase<undefined> {
  public constructor(options?: ErrorOptions) {
    super("Example failed", options);
  }
}
```

## テスト・検証のチェックリスト

- 言語切り替えは `setGlobalConfig({ lang })` で行い、同一インスタンスの `error.message` が切り替わることを確認する。
- 登録はクラス単位です。親クラスに登録しても子クラスには反映されないこと、子クラスには別途登録が必要であることを必要に応じて検証する。
- 未登録言語ではコンストラクターの既定メッセージにフォールバックすることを検証する。
- インスタンス生成後や `message` の初回読み取り後に `setErrorMessage` で登録しても、既存インスタンスの次回読み取りに反映されることを検証する。
- `meta` を書き換えると、既定メッセージのファクトリーも含めて次回読み取りから現在の `meta` が使われることを検証する。
- `static prefix`、`cause`、`instanceof`、`toString()`、`message` の列挙可能性など、`Error` としての振る舞いを必要に応じて確認する。
