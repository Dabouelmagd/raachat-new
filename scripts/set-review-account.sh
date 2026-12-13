#!/usr/bin/env bash
# حساب مراجعة آبل (App Review) على قاعدة الإنتاج — إيميل وكلمة سر شغّالين،
# ومعاهم محادثة فردية وجروب وقناة عشان المراجع يلاقي التطبيق مش فاضيًا.
#
# ليه موجود (١٣ ديسمبر ٢٠٢٦): خانة `Sign-In Information` في App Store Connect
# كان فيها **رقم موبايل وكلمة سر** — والدخول بقى **بالإيميل** من ٣ نوفمبر، يعني
# المراجع مايقدرش يدخل أصلًا والنسخة بترجع مرفوضة.
#
# 🔴 وتطبيق محادثات المراجع يدخله ويلاقيه فاضي بيترفض تحت «App completeness»
# (٢٫١) — فالسكربت بيزرع محتوى الحساب نفسه كمان، مش الحساب بس.
#
#   bash scripts/set-review-account.sh          # يعمل الحساب والمحتوى
#   bash scripts/set-review-account.sh --check  # يقول الحالة بلا أي كتابة
set -euo pipefail
cd "$(dirname "$0")/.."

# 🔴 `docker compose exec -T` بيوصّل stdin للحاوية وبيفضل مستنيه يقفل، والطرفية
# عمرها ما بتقفل — فالسكربت بيعلّق للأبد لو اتشغّل بالإيد (درس ٤ نوفمبر في
# `monitor.sh`). والنداءات اللي محتاجة stdin فعلًا بتاخد `< ملف` صريح تحت.
exec < /dev/null

MODE="${1:-setup}"
DC="docker compose -f docker-compose.prod.yml --env-file .env.production"
ENV_FILE=.env.production
PROBE=scripts/lib/reviewsetup.mjs

[ -f "$ENV_FILE" ] || { echo "❌ مفيش $ENV_FILE — شغّلي السكربت من /opt/rachat"; exit 3; }
[ -f "$PROBE" ] || { echo "❌ مفيش $PROBE — اعملي git pull الأول"; exit 3; }
DOMAIN=$(grep -E '^DOMAIN=' "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)
[ -n "$DOMAIN" ] || { echo "❌ DOMAIN مش متضبط في $ENV_FILE"; exit 3; }

if [ "$MODE" = "--check" ]; then
  REVIEW_MODE=check REVIEW_DOMAIN="$DOMAIN" \
    $DC exec -T -e REVIEW_MODE -e REVIEW_DOMAIN api node --input-type=module - < "$PROBE"
  exit $?
fi

if [ "$MODE" != "setup" ]; then
  echo "❌ وضع مش معروف: $MODE  (المتاح: بلا شيء، أو --check)"; exit 3
fi

echo "هيتعمل حساب دائم لمراجعة آبل على قاعدة الإنتاج:"
echo "  review@$DOMAIN        (باسم «حساب المراجعة») ← ده اللي يتكتب في App Store Connect"
echo "  review-peer@$DOMAIN   (باسم «زميل المراجعة») ← الطرف التاني في المحادثة"
echo
echo "ومعاهم محتوى: محادثة فردية (٥ رسائل) + جروب (٣) + قناة (٢)."
echo "الحسابان مالهمش رقم تليفون، فمسح الحسابات التجريبية مستحيل يلمسهم."
echo
echo "🔴 ولّدي كلمة السر في مدير كلمات السر عندك والصقيها هنا — مش هتتعرض ولا تتسجّل،"
echo "   وهتحتاجيها تكتبيها بإيدك في خانة Sign-In Information في App Store Connect."
printf 'الصقي كلمة السر: '
read -rs PASS < /dev/tty; echo
[ "${#PASS}" -ge 12 ] || { echo "❌ كلمة السر قصيرة — ١٢ حرفًا على الأقل"; exit 3; }

# `-e NAME` من غير `=value`: القيمة بتتمرّر من بيئة الصدفة مش من سطر الأوامر،
# فمابتبانش في `ps` على سيرفر مشترك (نفس مبدأ `set-fcm-key.sh`).
export REVIEW_PASSWORD="$PASS" REVIEW_DOMAIN="$DOMAIN" REVIEW_MODE=setup
OUT=$($DC exec -T -e REVIEW_PASSWORD -e REVIEW_DOMAIN -e REVIEW_MODE api \
        node --input-type=module - < "$PROBE" 2>&1) || { echo "$OUT"; exit 2; }
unset REVIEW_PASSWORD PASS
# 🔴 الحكم على `DONE`: السكربت الجوّاني بيخرج بـ2 لو الهاش المتخزّن ما اتحققش
# بـ`verifyPassword` (نفس دالة `auth.ts:243`)، فـ`DONE` معناها الحساب **بيدخل**
# مش إن الصفّ اتكتب. وكلمة السر عمرها ما بتعدّي في سطر أوامر — لا هنا ولا في
# `curl` — فمفيش منها أثر في `ps` على سيرفر مشترك.
printf '%s\n' "$OUT" | grep -q '^DONE' || { echo "$OUT"; echo "❌ ما طلعش DONE"; exit 2; }

echo
echo "✅ حساب المراجعة جاهز، والدخول بكلمة السر دي متحقَّق بنفس دالة تسجيل الدخول."
echo "   اكتبي في App Store Connect ← App Review Information ← Sign-In Information:"
echo "     User Name: review@$DOMAIN"
echo "     Password:  اللي لزقتيه دلوقتي (من مدير كلمات السر)"
