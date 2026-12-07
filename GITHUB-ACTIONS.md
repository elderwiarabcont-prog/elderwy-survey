# البناء عبر GitHub Actions ☁️ — Elderwy Survey

ده بديل أسهل لبناء الـ APK: من غير ما تثبّت Android Studio على جهازك، ومن غير ما تشغّل Gradle بنفسك. كل البناء بيتم على خوادم GitHub، وبعدها تنزّل ملف الـ APK جاهز من المتصفح.

> ملحوظة: ملفات البناء دي جاهزة في الحزمة: `.github/workflows/build-apk.yml` و`.gitignore`. كل اللي عليك هو رفع الحزمة على GitHub زي ما هو مشروح تحت.

---

## الخطوة 1: اعمل Repository جديد على GitHub

1. ادخل على https://github.com/new وسجّل بحسابك على GitHub.
2. **Repository name:** مثلاً `elderwy-survey`
3. اختار **Private** (خاص — كفاية، ومجاني) أو Public زي ما تحب.
4. دوس **Create repository** من غير ما تضيف README أو .gitignore من الموقع (الحزمة فيها كل حاجة جاهزة).

## الخطوة 2: ارفع محتويات الحزمة على الـ Repository

من جهازك (ويندوز)، افتح موجّه الأوامر (CMD) في مجلد الحزمة:

```
cd huawei-surveying-app-package
git init
git add .
git commit -m "Elderwy Survey v1.0.0"
git branch -M main
git remote add origin https://github.com/اسم-حسابك/elderwy-survey.git
git push -u origin main
```

> ⚠️ **مهم قبل الرفع:** ملف `.gitignore` الموجود في الحزمة بيمنع رفع `node_modules/` وملفات البناء وأي keystore تلقائياً. لكن لو هترفع من موقع GitHub بالسحب والإفلات (Upload files) بدل git، **احذف مجلد `node_modules` من الحزمة الأول** لأنه كبير جداً وملوش لازمة على GitHub (الـ Action بيثبّت الاعتماديات بنفسه).

## الخطوة 3: الـ Action يبني تلقائياً

- أول ما تعمل push، افتح صفحة الـ Repository على GitHub وادخل على تبويب **Actions**.
- هتلاقي تشغيل شغال باسم **Build debug APK** — بياخد عادة من 3 لـ 8 دقائق (أول مرة أطول لأنه بينزّل الأدوات والاعتماديات).
- ممكن كمان تشغّله يدوياً في أي وقت من تبويب Actions ← اختار **Build debug APK** ← دوس **Run workflow**.

الـ Action بيعمل إيه بالظبط (من ملف `.github/workflows/build-apk.yml`):
1. يثبّت Node.js 20 و JDK 17 و Android SDK (منصة 35 وأدوات بناء 35.0.0).
2. يشغّل `npm install` ثم `npx cap sync android`.
3. يبني نسخة التجربة: `./gradlew assembleDebug --no-daemon`.
4. يرفع ملف الـ APK الناتج كـ artifact قابل للتنزيل، محفوظ **30 يوماً**.

## الخطوة 4: نزّل الـ APK

1. من تبويب **Actions**، افتح التشغيل اللي خلص بنجاح (علامة ✅ خضرا).
2. انزل لآخر الصفحة لقسم **Artifacts** ونزّل **Elderwy-Survey-debug-apk**.
3. فكّ الضغط — جواه ملف `app-debug.apk`.
4. انقله على موبايلك وثبّته وجرّب كل حاجة: الـ GPS، والخريطة، والميزانية، وتصدير KMZ.

> النسخة دي **للتجربة بس**، ومتنفعش للنشر على المتجر. ولأنها نسخة debug فهي **مش محتاجة أي توقيع (keystore)** إطلاقاً.

---

## نسخة النشر (release) لاحقاً — بتحتاج keystore

لما تبقى جاهز للنشر على AppGallery:

- نسخة الـ release لازم تتوقّع بمفتاح خاص بيك (keystore). **اعمله بنفسك على جهازك** زي ما هو مشروح في `README.md` (الخطوة 3: توقيع نسخة النشر) — واحفظ الملف وكلمة السر في مكان آمن، **ولو ضاع مش هتقدر تحدّث التطبيق أبداً**.
- لو عايز تبني نسخة الـ release من GitHub Actions برضه، لازم تحفظ الـ keystore وكلمات السر كـ **GitHub Secrets** في إعدادات الـ Repository (Settings ← Secrets and variables ← Actions) — ودي خطوة تعملها أنت بنفسك من حسابك، ومحدش غيرك يعرفها:
  - `ANDROID_KEYSTORE_BASE64`: محتوى ملف الـ keystore بصيغة base64.
  - `KEYSTORE_PASSWORD` و`KEY_ALIAS` و`KEY_PASSWORD`.
- وبعدها الـ workflow بتاع الـ release بيحوّل الـ base64 لملف keystore وقت البناء ويمسحه بعدها. (الـ workflow الحالي في الحزمة بيبني نسخة debug بس — لو طلبت نسخة release من GitHub، نجهّز workflow تاني مخصوص ليها.)

---

## لو حصلت مشكلة في الـ Action

- افتح التشغيل الفاشل من تبويب Actions واقرأ آخر سطور الخطوة الحمرا (عادة بتكون واضحة: نقص اعتماديات أو خطأ في البناء).
- جرّب تشغيله تاني من **Re-run jobs**.
- لو غيّرت التطبيق بعدين: استبدل `www/index.html` بالنسخة الجديدة، واعمل push — الـ Action هيبني نسخة جديدة تلقائياً. (مش لازم تعمل `npx cap sync` بنفسك، الـ Action بيعمله.)
