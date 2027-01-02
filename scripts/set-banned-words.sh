#!/usr/bin/env bash
# يضبط فلتر الكلمات الممنوعة ويتأكد **بفحص حقيقي جوه الكونتينر** إنه بقى شغّال.
#
#   على السيرفر:  cd /opt/rachat && bash scripts/set-banned-words.sh /root/banned.txt
#   اطمّني بس:    bash scripts/set-banned-words.sh --check   (مابيغيّرش حاجة)
#   للإيقاف:      bash scripts/set-banned-words.sh --off
#
# الملف: كل سطر كلمة (أو مفصولة بفاصلة)، والأسطر اللي تبدأ بـ # تعليق.
# القايمة نفسها مابتتطبعش على الشاشة، ومابتعدّيش في سطر الأوامر (`ps` بيعرض
# الأوامر لكل مستخدمي السيرفر المشترك). والملف **مايتحطّش في الريبو**.
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env.production"
ENVF=.env.production
[ -f "$ENVF" ] || { echo "❌ مفيش $ENVF — شغّلي scripts/setup-env.sh الأول."; exit 1; }

# الصلاحية **قبل** أي كتابة: الملف فيه JWT_SECRET ومفاتيح Resend، ولو السكربت
# وقع في نصّه بعد الكتابة وقبل chmod كان بيسيبه 644 على سيرفر مشترك فيه أتوميشن
# مشروع تاني بصلاحية root.
chmod 600 "$ENVF"

PROBE_LIB=scripts/lib/bannedprobe.mjs

put() { # put KEY VALUE — من غير ما يطبع القيمة
  python3 - "$1" "$2" <<'PY'
import sys,re
k,v=sys.argv[1],sys.argv[2]; p='.env.production'; s=open(p).read()
s = re.sub(rf'^{k}=.*$', lambda m: f"{k}={v}", s, flags=re.M) if re.search(rf'^{k}=', s, re.M) else s+("" if s.endswith("\n") or not s else "\n")+f"{k}={v}\n"
open(p,'w').write(s)
PY
  chmod 600 "$ENVF"
}

_rd() { # _rd الأعلام اسم_المتغيّر — من الطرفية عشان اللصق متعدد السطور مايبلعش الإجابة
  if (exec 3</dev/tty) 2>/dev/null; then read "$1" "$2" < /dev/tty; else read "$1" "$2"; fi
}

# فحص الفلتر جوه الحاوية الشغّالة. بيرجّع: 0 = شغّال · 2 = واصل والقايمة فاضية
# · غير كده = مش واصل أو الحاوية واقفة. `PROBE_OUT` فيه الناتج.
probe() { # probe [كلمة_الفحص]
  local rc=0
  PROBE_OUT=$(RC_PROBE="${1:-}" $DC exec -T -e RC_PROBE api \
    node --input-type=module - < "$PROBE_LIB" 2>&1) || rc=$?
  return "$rc"
}

# استقصاء بدل انتظار ثابت: الـapi بياخد وقتًا مختلفًا حسب حمل السيرفر المشترك،
# و`sleep 5` كانت بتطلّع ❌ على سيرفر **سليم** لسه بيقوم (نفس درس TURN: الانتظار
# الثابت ماكانش بيكفي فالفحص بيكذب). بيستنى لحد ٤٠ ثانية للحالة المطلوبة.
wait_for() { # wait_for الحالة_المطلوبة [كلمة_الفحص]
  local want="$1" rc
  for _ in $(seq 1 20); do
    rc=0; probe "${2:-}" || rc=$?
    [ "$rc" = "$want" ] && return 0
    sleep 2
  done
  return 1
}

# وضع القراءة: بيقول الحالة الحقيقية جوه الكونتينر الشغّال ومابيكتبش حاجة.
# 🔴 والحكم في كود الخروج مش في النصّ: `|| true` القديمة كانت بتخلّي «شغّال»
# و«القايمة فاضية» و«الحاوية واقفة» كلهم **يخرجوا بصفر** — عدّاد نجاح واحد
# لتلات حالات علاجها مختلف.
if [ "${1:-}" = "--check" ]; then
  rc=0; probe || rc=$?
  echo "$PROBE_OUT"
  case "$rc" in
    0) exit 0 ;;
    2) exit 2 ;;
    *) echo "❌ الفحص ما عدّاش — لو حاوية الـ api واقفة شغّليها الأول (bash scripts/deploy-rachat.sh)."; exit 1 ;;
  esac
fi

if [ "${1:-}" = "--off" ]; then
  echo "⚠️ إيقاف الفلتر معناه إن أي كلام بيعدّي — وسياسة الخصوصية (بند ١١) بتوعد العميل بمرشّح آلي."
  printf 'متأكدة؟ اكتبي: yes أو نعم: ' >&2
  OK=""
  _rd -r OK || true
  case "$OK" in
    yes|YES|Yes|نعم|أيوه|ايوه|ايوة|أيوة) ;;
    *) echo "تمام، مفيش حاجة اتغيّرت."; exit 0;;
  esac
  put BANNED_WORDS ""
  echo "↪ إعادة تشغيل الـ API…"
  $DC up -d api >/dev/null
  # 🔴 فحص إيجابي إن الإيقاف **وصل للعملية** فعلًا. قبل كده الرسالة ✅ كانت
  # بتتطبع على مجرد إن الأمر عدّى — ونفس درس RETENTION: المفتاح في الملف
  # مابيعنيش إنه وصل للحاوية. و٢ هي بالظبط «واصل والقايمة فاضية».
  if ! wait_for 2; then
    echo "$PROBE_OUT"
    echo "❌ الإيقاف ما اتأكدش جوه الحاوية — القايمة اتفضّيت في الملف بس الفلتر مش مؤكَّد إنه وقف."
    exit 1
  fi
  echo "✅ الفلتر اتوقف — ومتحقَّق جوه الحاوية إن القايمة بقت فاضية فعلًا."
  exit 0
fi

FILE="${1:-}"
[ -n "$FILE" ] || { echo "❌ الاستخدام: bash scripts/set-banned-words.sh <ملف القايمة>   (أو --off / --check)"; exit 1; }
[ -f "$FILE" ] || { echo "❌ مفيش ملف على المسار ده: $FILE"; exit 1; }

# فحص قبلي: الطول والتكرار والتداخل، والأهم إنها مابتحجبش كلامًا سليمًا.
# 🔴 وبيتشغّل جوه **حاوية مؤقتة** مش على المضيف: ده كان الموضع الوحيد في كل
# `scripts/` اللي بينادي `node` على السيرفر نفسه — والسيرفر بيبني كله جوه Docker
# (`du -sh node_modules` بيرجّع «مش موجود»)، فوجود node عليه مش مضمون. ولو مش
# موجود كانت الرسالة تقول «القايمة ما عدّتش الفحص» والقايمة سليمة تمامًا:
# بصمة واحدة لسببين علاجهما مختلف. والقايمة بتعدّي في **بيئة** العملية.
echo "↪ فحص القايمة…"
LIST=$(RC_LIST="$(cat "$FILE")" $DC run --rm --no-deps -T -e RC_LIST \
  --entrypoint node api --input-type=module - < scripts/lib/bannedcheck.mjs) \
  || { echo "❌ القايمة ما عدّتش الفحص — **مفيش حاجة اتكتبت**. (لو السبب فوق مش عن القايمة، يبقى الحاوية أو الصورة، مش الملف.)"; exit 1; }
[ -n "$LIST" ] || { echo "❌ الفحص عدّى وطلّع قايمة فاضية — **مفيش حاجة اتكتبت**."; exit 1; }

# كلمة واحدة للفحص الحقيقي بعد التشغيل (أول كلمة في القايمة)
PROBE_WORD=${LIST%%,*}

put BANNED_WORDS "$LIST"
echo "↪ إعادة تشغيل الـ API…"
$DC up -d api >/dev/null

if ! wait_for 0 "$PROBE_WORD"; then
  echo "$PROBE_OUT"
  echo "❌ الفحص جوه الكونتينر فشل — **القايمة اتكتبت بس الفلتر مش مؤكَّد**. راجعي السبب فوق."
  exit 1
fi
echo "$PROBE_OUT"
echo "   (القايمة في .env.production بصلاحية 600، وماتتحطّش في الريبو.)"
