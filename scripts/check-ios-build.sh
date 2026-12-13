#!/usr/bin/env bash
# فحص حزمة iOS قبل الأرشفة — يتشغّل على الماك من جذر الريبو بعد `npx cap sync ios`.
#
# 🔴 ليه موجود: وظيفة أندرويد بتبني بوضع الـAPI وبتفشل لو `VITE_API_URL` ناقص أو
# فيه مسار (حارسان في `.github/workflows/android.yml`). أما **iOS فبيتبني على
# الماك بالإيد** — فنسيان المتغيّر بيطلّع **بناء الديمو**: التطبيق بيتثبّت
# ويفتح ويشتغل بالبيانات التجريبية، ومفيش ولا نداء شبكة ومفيش ولا خطأ، ويتصدّر
# للمتجر كده. ده بالظبط عطل ١٨ أكتوبر ٢٠٢٦ في الـAPK، بلا الحارس اللي منعه.
#
# والفرق متقاس مش مفترَض (١٢ ديسمبر ٢٠٢٦): بناء الديمو فيه **صفر** ملف بيحوي
# عنوان الـAPI، وبناء وضع الـAPI فيه **واحد** — لأن Vite بيحقن
# `import.meta.env.VITE_API_URL` حرفيًّا في الحزمة (`src/api/client.ts`).
set -euo pipefail
cd "$(dirname "$0")/.."

# آخر نسخة منشورة على App Store — **تتحدّث بعد كل رفعة ناجحة**، زي
# `PUBLISHED_NAME` في `androidBuild.test.ts`. سقف قديم معناه إن رفعة برقم
# مستهلَك تعدّي من هنا وآبل ترفضها بعد الرفع.
#
# 🔴 والرقم ده **يتقاس من آبل، مايتكتبش من الذاكرة**. كان مكتوبًا هنا `1.7`
# من ملاحظة قديمة، فالحارس قارن `1.8 > 1.7` وطلّع ✅ **كاذبة** — وفحص آبل
# نفسه هو اللي كشفها في ١٣ ديسمبر ٢٠٢٦:
#   «CFBundleShortVersionString [1.8] must contain a higher version than
#    that of the previously approved version [2.0.2]»
# ومصدره الوحيد الموثوق هو **رسالة Validate/Upload من آبل** أو صفحة النسخ
# في App Store Connect. (و`2.0.2` متسقة مع أندرويد اللي كان منشورًا عليه
# `2.0.5` — فالمنصتان كانتا على نفس خط الترقيم و«1.7» كانت غلطًا أصلًا.)
PUBLISHED_IOS="2.0.2"

SYNC="mobile/ios/App/App/public"
PBX="mobile/ios/App/App.xcodeproj/project.pbxproj"
CFG="mobile/capacitor.config.ts"
WF=".github/workflows/android.yml"

fail() { printf '❌ %s\n' "$1" >&2; exit 1; }
ok() { printf '✅ %s\n' "$1"; }

for f in "$PBX" "$CFG" "$WF"; do
  [ -f "$f" ] || fail "مش لاقي $f — شغّلي السكربت من جذر الريبو"
done

# ١) العنوان المتوقَّع من **مصدر واحد**: افتراضي وظيفة أندرويد. فلو الدومين
#    اتنقل يومًا، المنصتان بتتنقلا مع بعض ومستحيل تفترقا في سكوت.
ORIGIN=$(sed -n "s/.*|| '\(https:\/\/[^']*\)'.*/\1/p" "$WF" | head -1)
[ -n "$ORIGIN" ] || fail "مالقيتش عنوان الـAPI الافتراضي في $WF — الفرضية اتغيّرت"
case "${ORIGIN#*://}" in
  */*) fail "عنوان الـAPI في الوظيفة فيه مسار: $ORIGIN — لازم أصل بلا مسار" ;;
esac

# ٢) المزامنة حصلت فعلًا
[ -f "$SYNC/index.html" ] || fail "مفيش $SYNC/index.html — شغّلي: npx cap sync ios"

# ٣) الحكم الحاسم: الحزمة المتزامنة فيها عنوان الـAPI = وضع الـAPI مش الديمو
hits=$(grep -rl -- "$ORIGIN" "$SYNC" 2>/dev/null | wc -l | tr -d ' ') || true
if [ "$hits" = "0" ]; then
  fail "الحزمة المتزامنة مافيهاش $ORIGIN — ده **بناء ديمو**.
   التطبيق هيفتح ويشتغل ببيانات تجريبية بلا أي نداء شبكة وبلا أي خطأ.
   أعيدي البناء بالسطر اللي في docs/mobile-stores.md قسم ٤ وبعدها cap sync."
fi
ok "وضع الـAPI متأكَّد في الحزمة المتزامنة ($hits ملف فيه $ORIGIN)"

# ٤) اسم الحزمة = اللستة المنشورة (الهوية مابتتغيّرش بعد أول رفع)
app_id=$(sed -n 's/.*appId:[[:space:]]*"\([^"]*\)".*/\1/p' "$CFG" | head -1)
[ -n "$app_id" ] || fail "مالقيتش appId في $CFG"
bad=$(grep -c "PRODUCT_BUNDLE_IDENTIFIER = " "$PBX" || true)
good=$(grep -c "PRODUCT_BUNDLE_IDENTIFIER = $app_id;" "$PBX" || true)
[ "$bad" = "$good" ] || fail "اسم الحزمة في مشروع Xcode مش كله $app_id ($good من $bad)"
ok "اسم الحزمة $app_id في كل إعدادات Xcode"

# ٥) النسخة أعلى من المنشورة — آبل بترفض نسخة أقل أو مساوية
mv=$(sed -n 's/.*MARKETING_VERSION = \([0-9.]*\);.*/\1/p' "$PBX" | head -1)
[ -n "$mv" ] || fail "مالقيتش MARKETING_VERSION في $PBX"
higher=$(awk -v a="$mv" -v b="$PUBLISHED_IOS" 'BEGIN{
  na=split(a,x,"."); nb=split(b,y,"."); n=(na>nb?na:nb);
  for(i=1;i<=n;i++){ p=(i<=na?x[i]+0:0); q=(i<=nb?y[i]+0:0);
    if(p>q){print "1"; exit} if(p<q){print "0"; exit} }
  print "0" }')
[ "$higher" = "1" ] || fail "MARKETING_VERSION ($mv) مش أعلى من المنشور ($PUBLISHED_IOS) — آبل هترفض الرفع"
ok "النسخة $mv أعلى من المنشورة $PUBLISHED_IOS"

# ٦) رقم البناء — فحص مش تذكير (بقى معروفًا من ١٣ ديسمبر ٢٠٢٦).
#    آبل بترفض رقم بناء **مستهلَك لنفس النسخة** بعد الرفع — يعني الأرشيف
#    بيخلص والرفع بيقع، والدورة كلها تتعاد. نفس منطق `PLAY_MIN_VERSION_CODE`.
# 🔴 والرقمين دول **يتحدّثوا بعد كل رفعة ناجحة** — وإلا الفحص بيعدّي على رقم
#    مستهلَك تاني.
UPLOADED_IOS_VERSION="2.1.2"   # النسخة اللي الرقم تحت بيخصّها
UPLOADED_IOS_BUILD=1           # آخر رقم بناء اترفع لها فعلًا
bn=$(sed -n 's/.*CURRENT_PROJECT_VERSION = \([0-9]*\);.*/\1/p' "$PBX" | head -1)
[ -n "$bn" ] || fail "مفيش CURRENT_PROJECT_VERSION في مشروع Xcode"
if [ "$mv" = "$UPLOADED_IOS_VERSION" ] && [ "$bn" -le "$UPLOADED_IOS_BUILD" ]; then
  fail "رقم البناء $bn مستهلَك للنسخة $mv (اترفع لغاية $UPLOADED_IOS_BUILD) — آبل هترفض الرفع"
fi
ok "رقم البناء $bn مش مستهلَكًا للنسخة $mv"

printf '\n✅ الحزمة جاهزة للأرشفة\n'
