# İçerik rehberi

Sitedeki her şey `src/content/` altındaki dosyalardan üretilir. Sayılar, zaman şeridi,
proje sayfalarındaki günlük ve GitHub istatistikleri derleme sırasında hesaplanır;
elle güncellenecek bir sayı yoktur.

## Günlük kaydı eklemek

`src/content/log/` içine yeni bir `.md` dosyası ekle. Dosya adı serbest, tarihle
başlatmak düzen sağlar: `2026-11-26-yeni-ozellik.md`. Örnek: `src/content/log/_ornek.md`
(adı `_` ile başlayan dosyalar siteye eklenmez).

```md
---
date: 2026-11-26          # YYYY-AA-GG, YYYY-AA veya YYYY
kind: feature             # launch · feature · sold · close · learn · life · note
project: fikrin-hayati    # isteğe bağlı: projenin dosya adı
tr: 'Kısa Türkçe metin.'
en: 'Short English text.' # isteğe bağlı; yoksa Türkçesi gösterilir
link: 'https://…'         # isteğe bağlı
---
```

- `project` verilirse kayıt hem ana günlükte hem o projenin sayfasında görünür.
- Projenin başlangıcı (`start`) ve kapanışı/satışı (`end`) için kayıt yazmana gerek yok;
  bunlar otomatik eklenir. Aynı türden elle bir kayıt yazarsan otomatik olanın yerini alır.

## Proje eklemek / güncellemek

`src/content/projects/<ad>.mdx`. Yeni alanlar:

| Alan | Örnek | Ne işe yarar |
|---|---|---|
| `status` | `live`, `acquired`, `paused`, `sunset`, `failed`, `open-source` | Renk ve sekme (Yaşayan / Satılan / Ara verilen / Kapanan) |
| `start` / `end` | `'2021-10'`, `'2022'` | Zaman şeridi, yıllar ve otomatik günlük kayıtları |
| `repo` | `'mrabdullahsahin/fikrinhayati'` | Proje sayfasında "Kod geçmişi" bölümü |
| `url` | `'https://fikrinhayati.com'` | "Siteyi aç" düğmesi |
| `current` | `true` | Ana sayfada "Şu an: …" |

Bir GitHub reposuna `portfolio` konusunu (topic) eklersen, proje dosyası olmasa bile
"Açık kaynak" projesi olarak siteye kendiliğinden eklenir (sonraki derlemede).

## Yazıyı bir projeye bağlamak

Yazının üst bilgisine `projects: ['fikrin-hayati']` ekle; yazı o projenin sayfasında
"İlgili yazılar" altında listelenir. `readTime` artık gerekmez, metinden hesaplanır.

## Dış linkler ve UTM

Linkleri sade yaz; UTM parametreleri derleme sırasında eklenir (`src/lib/utm.ts`).

- `utm_source=abdullahsahin.org`, `utm_medium=referral`
- `utm_campaign`: `projects`, `writing` veya `log`
- `utm_content`: dosyanın adı (proje, yazı ya da günlük kaydı)

Linke elle yazdığın bir UTM parametresi korunur. Alt alan adları da dış link sayılır.

## GitHub istatistikleri

`pnpm build` önce `scripts/github-stats.mjs` çalıştırır: `repo` alanı olan projelerin
commit geçmişini okur ve `src/data/github.json` dosyasına yazar. GitHub'a ulaşılamazsa
dosyadaki son veriler kullanılır, derleme bozulmaz.

- Yerelde hızlı derleme: `SKIP_GITHUB_STATS=1 pnpm build`
- Sadece istatistikleri yenile: `pnpm stats`
- GitHub Actions her gün 03:17 UTC'de siteyi `master` dalından yeniden derler.
