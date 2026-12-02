#!/usr/bin/env bash
# الرحلة اليومية لرع شات: بتدخل بحسابَي فحص، تبعت رسالة، تتأكد إنها وصلت
# واتقرت، وتجرّب الترجمة والاكتشاف والإعلانات — وتكتب النتيجة في `.journey-last`.
#
# **مابتبعتش إيميل بنفسها**: `monitor.sh` بيقرا العلامة وبينبّه على تغيّر الحالة
# زي باقي الفحوص. يعني مفيش منظومة تنبيه تانية تتدرّف عن الأولى.
#
# ليه موجود (بطلب داليا ٢ ديسمبر ٢٠٢٦): المراقبة فيها ١٠ فحوص و**ولا واحد فيهم
# بيسجّل دخول** — كلهم بنية تحتية. فممكن يكونوا كلهم خضرا والمستخدم مش قادر يدخل.
#
# ⚠️ وحدّها مكتوب في `server/src/lib/journey.ts`: بتمشي بحساب **معروف وصحيح**،
# فبتمسك الانقطاع مش عطل تجربة الاستخدام.
#
#   bash scripts/daily-journey.sh --setup   # يعمل حسابَي الفحص (مرة واحدة)
#   bash scripts/daily-journey.sh --check   # يشغّلها ويطبع، بلا كتابة علامة
#   bash scripts/daily-journey.sh           # يشغّلها ويكتب العلامة (الكرون)
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=scripts/lib/journeymark.sh
. scripts/lib/journeymark.sh

# 🔴 `docker compose exec -T` بيوصّل stdin للحاوية وبيفضل مستنيه يقفل، والطرفية
# عمرها ما بتقفل — فالسكربت بيعلّق للأبد لو اتشغّل بالإيد (درس ٤ نوفمبر: المراقبة
# كانت بتوقف عند فحص الداتابيز والباقي مابيشتغلش). والنداءات اللي محتاجة stdin
# فعلًا بتاخد `< ملف` صريح تحت.
exec < /dev/null

MODE="${1:-run}"
DC="docker compose -f docker-compose.prod.yml --env-file .env.production"
ENV_FILE=.env.production

[ -f "$ENV_FILE" ] || { echo "❌ مفيش $ENV_FILE — شغّلي السكربت من /opt/rachat"; exit 3; }
cfg() { grep -E "^$1=" "$ENV_FILE" | tail -n1 | cut -d= -f2- || true; }
DOMAIN=$(cfg DOMAIN)

# بيحطّ مفتاحًا في .env.production بأمان: **بلا sed** لأن القيمة ممكن تكون فيها
# `|` أو `&` أو `\` فتبوّظ الاستبدال — والقيمة هنا كلمة سر من مدير كلمات السر.
put_key() {
  local k=$1 v=$2 tmp
  tmp=$(mktemp)
  grep -v "^$k=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$k" "$v" >> "$tmp"
  cat "$tmp" > "$ENV_FILE"   # cat مش mv: بيحافظ على المالك والصلاحيات
  rm -f "$tmp"
  chmod 600 "$ENV_FILE"
}

if [ "$MODE" = "--setup" ]; then
  echo "هيتعمل حسابان دائمان للفحص اليومي على قاعدة الإنتاج:"
  echo "  journey1@$DOMAIN  ·  journey2@$DOMAIN   (باسم «فحص يومي ١» و«فحص يومي ٢»)"
  echo "مالهمش رقم تليفون، فمسح الحسابات التجريبية مستحيل يلمسهم."
  echo
  echo "🔴 ولّدي كلمة السر في مدير كلمات السر عندك والصقيها هنا — مش هتتعرض ولا تتسجّل."
  printf 'الصقي كلمة السر: '
  read -rs PASS < /dev/tty; echo
  [ "${#PASS}" -ge 12 ] || { echo "❌ كلمة السر قصيرة — ١٢ حرفًا على الأقل"; exit 3; }

  export JOURNEY_PASSWORD="$PASS"
  # `-e NAME` من غير `=value`: القيمة بتتمرّر من بيئة الصدفة مش من سطر الأوامر،
  # فمابتبانش في `ps` على سيرفر مشترك (نفس مبدأ `set-fcm-key.sh`).
  if $DC exec -T -e JOURNEY_PASSWORD -e "JOURNEY_DOMAIN=$DOMAIN" \
       api node --input-type=module - < scripts/lib/journeysetup.mjs; then
    put_key JOURNEY_EMAIL1 "journey1@$DOMAIN"
    put_key JOURNEY_EMAIL2 "journey2@$DOMAIN"
    put_key JOURNEY_PASSWORD "$PASS"
    unset JOURNEY_PASSWORD
    echo "✅ الحسابان جاهزان والإعداد اتكتب في $ENV_FILE"
    echo "جرّبي دلوقتي:  bash scripts/daily-journey.sh --check"
  else
    unset JOURNEY_PASSWORD
    echo "❌ إنشاء الحسابين فشل — مفيش حاجة اتكتبت في $ENV_FILE"
    exit 2
  fi
  exit 0
fi

E1=$(cfg JOURNEY_EMAIL1); E2=$(cfg JOURNEY_EMAIL2); PW=$(cfg JOURNEY_PASSWORD)
if [ -z "$E1" ] || [ -z "$E2" ] || [ -z "$PW" ]; then
  echo "⚠️ حسابا الفحص مش متظبطين — شغّلي:  bash scripts/daily-journey.sh --setup"
  exit 3
fi

export JOURNEY_PASSWORD="$PW"
set +e
OUT=$(timeout -k 5 150 $DC exec -T -e JOURNEY_PASSWORD -e "JOURNEY_EMAIL1=$E1" -e "JOURNEY_EMAIL2=$E2" \
        api node --input-type=module - < scripts/lib/journeyrun.mjs 2>&1)
RC=$?
set -e
unset JOURNEY_PASSWORD

SUMMARY=$(printf '%s\n' "$OUT" | head -n1)
# الخروج بـ timeout أو بفشل الحاوية مابيطلّعش ملخّصًا — فبنكتب سببًا واضحًا بدل سطر فاضي
case "$SUMMARY" in
  ok\ *|fail\ *) : ;;
  *) SUMMARY="fail: الرحلة ما اشتغلتش (كود $RC) — $(printf '%s' "$SUMMARY" | cut -c1-80)" ;;
esac

echo "=== $(date -u '+%F %H:%M')UTC — الرحلة اليومية"
printf '%s\n' "$OUT"

[ "$MODE" = "--check" ] && exit "$RC"

# العلامة بتتكتب في الحالتين — الرحلة اللي بتفشل كل يوم لازم تبان **فاشلة** مش **قديمة**
journey_mark_write "$SUMMARY"
exit "$RC"
