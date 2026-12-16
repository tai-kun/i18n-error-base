import { typeTableDetailsIds, routeByBrowserLanguage } from "@tai-kun/blume-integrations";
import { defineConfig } from "blume";
import { filesystem, githubReleases } from "blume/sources";

const PROJECT_NAME = "i18n-error-base";
const GITHUB_REPO = "i18n-error-base";
const GITHUB_OWNER = "tai-kun";

export default defineConfig({
  integrations: [typeTableDetailsIds(), routeByBrowserLanguage()],

  title: PROJECT_NAME,
  description: `Documentation for ${PROJECT_NAME}`,

  github: {
    repo: GITHUB_REPO,
    owner: GITHUB_OWNER,
  },

  content: {
    sources: [
      filesystem(),
      githubReleases({
        repo: GITHUB_REPO,
        owner: GITHUB_OWNER,
        prefix: "changelog",
      }),
    ],
  },
  deployment: {
    base: `/${GITHUB_REPO}`,
    site: `https://${GITHUB_OWNER}.github.io`,
  },

  i18n: {
    locales: [
      {
        code: "ja",
        label: "日本語",
      },
      {
        code: "ko",
        label: "한국어",
      },
      {
        code: "zh-TW",
        label: "繁體中文",
      },
      {
        code: "zh-CN",
        label: "简体中文",
      },
      {
        code: "en",
        label: "English",
      },
      {
        dir: "rtl",
        code: "ar",
        label: "العربية",
      },
      {
        code: "bg",
        label: "Български",
      },
      {
        code: "bn",
        label: "বাংলা",
      },
      {
        code: "ca",
        label: "Català",
      },
      {
        code: "cs",
        label: "Čeština",
      },
      {
        code: "da",
        label: "Dansk",
      },
      {
        code: "de",
        label: "Deutsch",
      },
      {
        code: "el",
        label: "Ελληνικά",
      },
      {
        code: "es",
        label: "Español",
      },
      {
        dir: "rtl",
        code: "fa",
        label: "فارسی",
      },
      {
        code: "fi",
        label: "Suomi",
      },
      {
        code: "fr",
        label: "Français",
      },
      {
        dir: "rtl",
        code: "he",
        label: "עברית",
      },
      {
        code: "hi",
        label: "हिन्दी",
      },
      {
        code: "hr",
        label: "Hrvatski",
      },
      {
        code: "hu",
        label: "Magyar",
      },
      {
        code: "id",
        label: "Bahasa Indonesia",
      },
      {
        code: "it",
        label: "Italiano",
      },
      {
        code: "nl",
        label: "Nederlands",
      },
      {
        code: "no",
        label: "Norsk",
      },
      {
        code: "pl",
        label: "Polski",
      },
      {
        code: "pt",
        label: "Português",
      },
      {
        code: "pt-BR",
        label: "Português (Brasil)",
      },
      {
        code: "ro",
        label: "Română",
      },
      {
        code: "ru",
        label: "Русский",
      },
      {
        code: "sk",
        label: "Slovenčina",
      },
      {
        code: "sr",
        label: "Српски",
      },
      {
        code: "sv",
        label: "Svenska",
      },
      {
        code: "th",
        label: "ไทย",
      },
      {
        code: "tr",
        label: "Türkçe",
      },
      {
        code: "uk",
        label: "Українська",
      },
      {
        code: "vi",
        label: "Tiếng Việt",
      },
    ],
    defaultLocale: "ja",
  },
  navigation: {
    repo: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`,
    tabs: [
      {
        path: "/",
        label: {
          ar: "المستندات",
          bg: "Документация",
          bn: "নথিপত্র",
          ca: "Documentació",
          cs: "Dokumentace",
          da: "Dokumentation",
          de: "Dokumentation",
          el: "Τεκμηρίωση",
          en: "Documents",
          es: "Documentación",
          fa: "مستندات",
          fi: "Dokumentaatio",
          fr: "Documentation",
          he: "תיעוד",
          hi: "दस्तावेज़",
          hr: "Dokumentacija",
          hu: "Dokumentáció",
          id: "Dokumentasi",
          it: "Documentazione",
          ja: "ドキュメント",
          ko: "문서",
          nl: "Documentatie",
          no: "Dokumentasjon",
          pl: "Dokumentacja",
          pt: "Documentação",
          ro: "Documentație",
          ru: "Документация",
          sk: "Dokumentácia",
          sr: "Документација",
          sv: "Dokumentation",
          th: "เอกสาร",
          tr: "Belgeler",
          uk: "Документація",
          vi: "Tài liệu",
          "pt-BR": "Documentação",
          "zh-CN": "文档",
          "zh-TW": "文件",
        },
      },
      {
        path: "/changelog",
        label: {
          ar: "سجل التغييرات",
          bg: "История на промените",
          bn: "পরিবর্তনলগ",
          ca: "Registre de canvis",
          cs: "Historie změn",
          da: "Ændringslog",
          de: "Änderungsprotokoll",
          el: "Ιστορικό αλλαγών",
          en: "Changelog",
          es: "Registro de cambios",
          fa: "تاریخچه تغییرات",
          fi: "Muutosloki",
          fr: "Journal des modifications",
          he: "יומן שינויים",
          hi: "परिवर्तन लॉग",
          hr: "Dnevnik promjena",
          hu: "Változásnapló",
          id: "Catatan perubahan",
          it: "Registro delle modifiche",
          ja: "変更履歴",
          ko: "변경 내역",
          nl: "Wijzigingslogboek",
          no: "Endringslogg",
          pl: "Dziennik zmian",
          pt: "Registo de alterações",
          ro: "Jurnal de modificări",
          ru: "Журнал изменений",
          sk: "História zmien",
          sr: "Дневник промена",
          sv: "Ändringslogg",
          th: "บันทึกการเปลี่ยนแปลง",
          tr: "Değişiklik günlüğü",
          uk: "Журнал змін",
          vi: "Nhật ký thay đổi",
          "pt-BR": "Registro de alterações",
          "zh-CN": "更新日志",
          "zh-TW": "變更記錄",
        },
      },
    ],
  },
});
