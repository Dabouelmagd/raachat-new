# بلاي: إقرار Trader + توثيق D-U-N-S — الحالة والخطوات

> **الحالة: ١٦ ديسمبر ٢٠٢٦.** الملف ده بيجمع اللي **اتقاس فعلًا** (من شهادة D-U-N-S
> ومن المستخرج الرسمي ومن الصفحات المنشورة) مع اللي **جوجل بتطلبه بالحرف** (بروابطه)،
> والترتيب الآمن للتنفيذ. أي بند يخلص يتحدّث هنا **وفي `docs/gaps.md` في نفس الـcommit**.

---

## ١) الخلاصة

بندان منفصلان تمامًا، وجوجل بتقول ده صراحةً («The trader status declaration is separate
to the existing developer identity verification process»):

| البند | الميعاد | العقوبة | متوقف على إيه |
|---|---|---|---|
| **إقرار Trader** | **١ فبراير ٢٠٢٧** | وقف التحديثات **وإزالة التطبيقات من بلاي عالميًا** | مفيش — ينفع **النهاردة** |
| **تطابق D-U-N-S** | مستمر (شرط دائم) | «account restrictions» | تحديث العنوان عند D&B |

**فالتنفيذ على التوازي**: الإقرار مايستناش العنوان، والعنوان مايستناش الإقرار.

---

## ٢) الحالة المقيسة — **اسمان وثلاثة عناوين**

### الاسم

| المصدر | الاسم | الحكم |
|---|---|---|
| المستخرج الرسمي (قيد ١٢٦١١) | داتا لايف لخدمات الذكاء الصناعي **بمختلف أنواعها** | المرجع |
| **شهادة D-U-N-S** | `DATA LIFE FOR ALL TYPES OF ARTIFICIAL INTELLIGENCE SERVICES` | ✅ **مطابق** |
| الصفحات المنشورة | داتا لايف لخدمات الذكاء الصناعي | ⚠️ الصيغة المختصرة |

**والاسم هو النصّ الأصعب عند جوجل** («The name listed on the business registration
document must match the name listed on the business's Dun & Bradstreet profile») —
وهو **مظبوط بالفعل**. ده أحسن خبر في الملف ده.

### العنوان

| المصدر | العنوان | الحكم |
|---|---|---|
| المستخرج، بعد تعديل **٢٤/٠٣/٢٠٢٦** | العقار رقم ١، عمارات نقابة المهندسين، شقة ١٤، **مدينة نصر**، القاهرة | المرجع |
| **شهادة D-U-N-S** (١٣ يناير ٢٠٢٦) | `12 El Obour Buildings, Salah Salem Street, **Heliopolis**, Cairo` | ❌ |
| الصفحات المنشورة | ٥٩ شارع لبنان، **المهندسين، الجيزة** | ❌ (**فرع** في المستخرج) |

**🔴 وتصحيح لكلام كان مكتوب في `CLAUDE.md`:** كان مكتوب إن D-U-N-S «على المقر القديم»،
واللي كان مفهومًا منه إنه عنوان المهندسين المنشور. **مش ده** — الشهادة عليها عنوان
**تالت** (مصر الجديدة) مش موجود على الصفحات ولا هو المقر المقيَّد. فالتلاتة مختلفون،
والتصحيح ده بيغيّر حجم الشغل: التصليح عند D&B **عنوان واحد**، مش مطابقة لعنوان منشور.

---

## ٣) اللي جوجل بتطلبه — بالحرف

- **التطابق شرط:** «If your developer account represents an organization, you must ensure
  that the **legal name and address in your Google payments profile match those in your
  Dun & Bradstreet profile**.»
  ([answer/13628312](https://support.google.com/googleplay/android-developer/answer/13628312))
- **والتعديل بيتعمل عند D&B مش عند جوجل:** «If your organization's name or address changes,
  make sure the change is reflected in the Dun and Bradstreet profile associated with your
  developer account.»
  ([answer/13634888](https://support.google.com/googleplay/android-developer/answer/13634888))
- **🔴 ورقم D-U-N-S نفسه مابيتغيّرش على profile قايم:** «you can't update some details, such
  as the country, account type … and D-U-N-S number (for organization accounts), on an
  existing payments profile.»
  ([answer/16260648](https://support.google.com/googleplay/android-developer/answer/16260648))
  — فلو الحساب متوثَّق برقم **تاني**، ده مش تعديل بيانات، ده payments profile جديد أو دعم.
- **والعنوان بيتنشر:** «Google displays your legal name, D-U-N-S number, legal address,
  developer email address, and developer phone number on Google Play.»
- **وD-U-N-S مجاني:** «Applying for a D-U-N-S number through Dun & Bradstreet is a completely
  free process. Be aware of third-party services that may attempt to charge high
  administrative fees.» — وبتاخد وقتًا (جوجل بتقول إصداره ممكن يوصل **٣٠ يومًا**).
- **وTrader:** «Failure to declare your trader status by the **February 1, 2027** deadline may
  trigger enforcement including **app update blocks and removal from the Play Store
  globally**.» ([answer/17594752](https://support.google.com/googleplay/android-developer/answer/17594752))
  والنشر العلني لبيانات الـtrader بيبدأ **١ مارس ٢٠٢٧**، **عالميًا** مش في أوروبا بس.

---

## ٤) الترتيب

### خطوة ٠ — قراءة بحتة في Play Console (قبل أي حاجة)

**مفيش خطوة تانية ليها معنى قبل دي**، لأن كل اللي بعدها متوقف على اللي الحساب شايله فعلًا.
وأنا مابشوفش Play Console فدي عندك. المطلوب أربع إجابات:

1. حالة التوثيق: متوثَّق ولا لأ (Play Console ← **Manage account** ← Developer account).
2. **رقم D-U-N-S المربوط بالـpayments profile** — هو `84-920-4692` ولا رقم تاني؟
3. الاسم والعنوان المخزّنين في الـpayments profile (دول اللي هيتنشروا).
4. **Trader status** اتقدّم ولا لسه (نفس الصفحة، بند منفصل).

### خطوة ١ — إقرار Trader (ينفع النهاردة، ومستقل تمامًا)

الاحتمال الراجح إن الإجابة **Trader**: التطبيق منشور في ١٧٨ دولة (فداخل الاتحاد الأوروبي
والمملكة المتحدة)، وفيه نظام إعلانات، والشركة بتشتغل بيه تجاريًا — ونصّ جوجل بيعتبر
الدخل المنتظم ولو من إعلانات على تطبيق مجاني **trader**.

**🔴 وده إقرار قانوني مش خانة:** الإقرار الكاذب بإنك **مش** trader محظور صراحةً
(UCPD الأوروبي وDMCCA البريطاني) والعقوبة ممكن توصل لإيقاف الحساب عالميًا. فالصياغة
النهائية للمحامي، إنما **مفيش سبب للتأخير** — الاتجاه واضح.

### خطوة ٢ — تحديث العنوان عند D&B (دي أطول خطوة زمنًا، فتبدأ بالتوازي)

الهدف: يبقى عنوان D-U-N-S = **المقر المقيَّد** (مدينة نصر). الجهة هي اللي أصدرت الشهادة —
**CRIF Gulf DWC LLC** بوصفها شريك شبكة D&B للمنطقة — ومعاها رقم `84-920-4692` والمستخرج
الرسمي كمستند مؤيِّد.

⚠️ **والتحديث مجاني** زي الإصدار — أي طرف بيطلب رسومًا إدارية عالية على ده، ده مش D&B.

### خطوة ٣ — مطابقة الـpayments profile

بعد ما D&B تتحدّث: الاسم والعنوان في الـpayments profile يتظبطوا على **نفس** الصيغة.
والاسم يتكتب بالصيغة الكاملة اللي على الشهادة.

### خطوة ٤ — الصفحات المنشورة (مربوطة بالمحامي، ومستقلة عن بلاي)

الستة مواضع (٣ صفحات × لغتين) + `legal.config.json`، باسم المستخرج الكامل وعنوان المقر.
المذكرة جاهزة ومبعوتة: `docs/legal/lawyer-memo-company-data-2026-11.md`.
**ومش شرط لتوثيق بلاي** — ده التزام مصري مستقل (١٥١/٢٠٢٠)، وجوجل بتقارن بالمستخرج
وD&B مش بصفحاتنا.

---

## ٥) تنبيهات

- **🔴 العنوان هيتنشر على صفحة التطبيق عالميًا من ١ مارس ٢٠٢٧** — فالمقر المقيَّد (شقة في
  عمارات نقابة المهندسين) هيبقى معروضًا لأي حد. هو منشور في السجل التجاري أصلًا، إنما
  الفرق إنه هيبقى على صفحة المتجر قدام المستخدمين. **قرارك لو فيه عنوان مراسلات تاني
  مقيَّد ينفع.**
- **ومفيش علاقة بين ده وبين «DDA Advertising»** (الحساب المقفول من ٢٠ مارس ٢٠٢٤) — اللستة
  تحت حساب **DataLifeAI**، وهو الحساب اللي البندين دول عليه.
- **وآبل عندها إقرار DSA منفصل** (App Store Connect ← Business ← Agreements ← Compliance)،
  ميعاده عدّى من ٢٠٢٥ فالأغلب متعمول — **يتأكّد منه مع أول دخول**، وبيُنشَر في دول
  الاتحاد الأوروبي وحدها (على عكس بلاي اللي بتنشر عالميًا).
