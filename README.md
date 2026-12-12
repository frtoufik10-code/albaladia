# تطبيق «البلدية»: من الصفر حتى APK على هاتفك

كلش يتدار **من الهاتف**، بلا حاسوب، وبلا ما تدفع والو.

في الأخير يكون عندك:
- ✅ قاعدة بيانات أونلاين (Firebase)
- ✅ رابط للتطبيق يتفتح من أي هاتف (GitHub Pages)
- ✅ **ملف APK** تثبّتو وتعطيه للمواطنين (يتبنى وحدو في GitHub)

---

## كيفاش تخدم الحكاية (فهم قبل ما تبدا)

```
 هاتف المواطن (APK أو الرابط)
          │
          ▼
     ┌──────────┐      Firebase = «الخادم» تاع Google
     │ Firebase │  ← الحسابات (Authentication)
     │          │  ← الشكاوى والردود والمواعيد (Firestore)
     └──────────┘  ← الحارس: شكون يشوف واش (Rules)
          ▲
          │
 هاتف رئيس البلدية (نفس التطبيق، لوحة خاصة)
```

- **Firebase:** وين تتخزن البيانات. مجاني في البداية.
- **GitHub:** وين يتحط الكود تاع التطبيق. يعطيك **رابط** للتطبيق، و**يبني ملف APK** وحدو في كل مرة تبدّل حاجة.

---

## المرحلة 1: Firebase (تقريباً 10 دقايق)

1. افتح **console.firebase.google.com** وادخل بحساب Gmail.
2. **Create a project** ← سمّيه `albaladia` ← Analytics تقدر تطفيه.
3. اضغط على أيقونة الويب **`</>`** ← سمّيه «البلدية» ← **Register app**.
   يطلعلك كود فيه `firebaseConfig`. **خلّي هذي الصفحة**، تحتاجها في المرحلة 2.
4. **Build ← Authentication ← Get started ← Sign-in method**:
   فعّل **Email/Password** و **Anonymous**.
5. **Build ← Firestore Database ← Create database**:
   Location = **europe-west1** ← **Production mode**.
6. في Firestore ادخل لتبويب **Rules**، امسح كل اللي فيه، والصق محتوى الملف `firestore.rules`، واضغط **Publish**.

---

## المرحلة 2: GitHub (تقريباً 15 دقيقة)

### أ. أنشئ الحساب والمستودع
1. ادخل لـ **github.com** وأنشئ حساب.
2. اضغط **+** ← **New repository**.
   - الاسم: `albaladia`
   - اختار **Public** (لازم Public باش يكون مجاني)
   - **Create repository**

### ب. ارفع الملفات
1. فك الضغط على الملف `albaladia-app.zip` في الهاتف (تطبيق «الملفات» ← اضغط عليه ← Extract).
2. في صفحة المستودع: **Add file ← Upload files**.
3. اختار **كل الملفات** اللي خرجو من الـ zip ← **Commit changes**.

### ج. حط معلومات Firebase
1. في المستودع اضغط على الملف `firebase-config.js` ← أيقونة القلم ✏️.
2. بدّل كل `PASTE...` بالقيم اللي في صفحة Firebase (المرحلة 1، الخطوة 3).
   مثال:
   ```js
   apiKey: "AIzaSyB...",
   authDomain: "albaladia-1234.firebaseapp.com",
   projectId: "albaladia-1234",
   ...
   ```
3. **Commit changes**.

### د. أنشئ «مصنع» الـ APK
1. **Add file ← Create new file**.
2. في خانة الاسم اكتب بالضبط: `.github/workflows/build.yml`
   (كي تكتب `/` يولّي فولدر وحدو).
3. الصق محتوى الملف `build.yml` كامل ← **Commit changes**.

### هـ. فعّل الرابط
1. **Settings ← Pages**.
2. Source: **Deploy from a branch** ← Branch: **main** و **/(root)** ← **Save**.
3. بعد دقيقة ولا زوج يطلعلك الرابط: `https://اسمك.github.io/albaladia/`
4. ⚠️ **ارجع لـ Firebase**: Authentication ← **Settings** ← **Authorized domains** ← **Add domain** ← اكتب `اسمك.github.io`.

---

## المرحلة 3: نزّل الـ APK وثبّتو

1. في المستودع ادخل لتبويب **Actions**. تشوف «Build APK» يخدم (دائرة صفرا 🟡).
   يدّي **5 حتى 8 دقايق**. كي يكمل تولّي ✅ خضرا.
2. ارجع للصفحة الرئيسية تاع المستودع ← على اليمين **Releases** ← افتح آخر نسخة.
3. اضغط على **albaladia.apk** باش تنزّلو.
4. افتحو ← إذا قالك «مصدر غير معروف» ← **Settings ← Allow from this source** ← **Install**.
   إذا طلع تحذير Play Protect ← **Install anyway** (لأن التطبيق جديد وماهوش من Play Store).

🎉 دركا عندك أيقونة **البلدية** الخضرا في الهاتف.

> **كل مرة تبدّل ملف في GitHub، يتبنى APK جديد وحدو** في Releases.
> باش تعطيه للمواطنين: ابعثلهم رابط صفحة Releases، ولا الرابط تاع Pages.

---

## المرحلة 4: اجعل الرئيس «رئيس»

1. افتح التطبيق ← **إنشاء حساب** برقم رئيس البلدية.
2. **حسابي** ← في الأسفل **رقم الحساب (UID)** ← **نسخ**.
3. في Firebase: **Firestore ← Start collection**:
   - Collection ID: `admins`
   - Document ID: الصق الـ UID
   - Field: `role` ← Value: `mayor` ← **Save**
4. في التطبيق: اخرج وعاود ادخل ← تطلع **لوحة رئيس البلدية** 🎉

---

## كيفاش البيانات محمية

- **الشكوى** (العنوان، الصورة، الموقع، الرد): يشوفها الجميع.
- **اسم ورقم صاحب الشكوى**: **الرئيس فقط**. هذا مضمون من الخادم، ماشي غير من الواجهة.
- **الرد وتبديل الحالة والإعلانات والمشاريع**: الرئيس فقط.
- **الضيف**: يتصفح ويبعث شكوى بلا اسم، لكن ما يقدرش يصوّت ولا يحجز موعد.

---

## لاحقاً

- **الفيديو:** يحتاج خطة Blaze في Firebase (ببطاقة بنكية، مجانية حتى حد معيّن). بعدها فعّل Storage، والصق `storage.rules`، وبدّل `useStorage = true` في `firebase-config.js`.
- **التحقق من الرقم برمز SMS:** حالياً التطبيق ما يتأكدش من رقم الهاتف. هذي نزيدوها من بعد.
- **Google Play:** يحتاج حساب مطوّر (25 دولار مرة وحدة) ونسخة موقّعة.
- **مواطن نسا كلمة السر:** Firebase ← Authentication ← Users ← احذف حسابو (`الرقم@baladia.app`)، وهو يعاود يسجّل.

---

## مشاكل شائعة

| المشكل | الحل |
|---|---|
| «التطبيق مازال ما تربطش بـ Firebase» | `firebase-config.js` مازال فيه PASTE |
| «طريقة الدخول ماهيش مفعّلة» | فعّل Email/Password و Anonymous |
| «ما عندكش الصلاحية» | القواعد ماهيش منشورة (المرحلة 1، الخطوة 6) |
| الدخول ما يخدمش من رابط github.io | زيد الدومين في Authorized domains |
| Actions حمرا ❌ | اضغط عليها، صوّر الخطأ وابعثهولي |
| ما كاينش Releases | استنى Actions حتى تكمل ✅ |
