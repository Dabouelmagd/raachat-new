#!/usr/bin/env bash
# يضبط مفاتيح إرسال كود التحقق (Resend للإيميل و/أو Twilio للرسائل) في .env.production
# القيم بتتكتب على السيرفر وماتظهرش على الشاشة ولا بتتسجّل في history.
# التشغيل:  cd /opt/rachat && bash scripts/set-otp-keys.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.production ] || { echo "❌ مفيش .env.production — شغّلي scripts/setup-env.sh الأول"; exit 1; }

# 🔴 الصلاحية بتتظبط **قبل** أي كتابة مش بعدها: لو السكربت وقع في النص (وده
# حصل فعلًا — شوفي envv تحت)، المفتاح بيبقى اتكتب والـchmod ماوصلش، فيفضل
# الملف مقروءًا للكل على سيرفر مشترك. والسطر في الآخر باقٍ كما هو.
chmod 600 .env.production

# 🔴 قراءة قيمة من `.env.production` **زي ما Compose بيقراها**، وبلا ما تفشّل
# السكربت لو المفتاح مش موجود.
#
# العطل اللي ده بيصلحه (اتكشف ٣٠ ديسمبر ٢٠٢٦): السطر كان
# `CURF=$(grep -E '^EMAIL_FROM=.+' … | head -1 | cut -d= -f2-)` — ولو المفتاح
# مش موجود، grep بترجّع ١، و`pipefail` بتخلّي الأنبوبة كلها ١، و`set -e`
# **بتقتل السكربت في سكوت** بعد ما يكون كتب `RESEND_KEY` وقبل `EMAIL_FROM`
# والـTwilio والـchmod وإعادة التشغيل. النتيجة: مفتاح مكتوب، وقناة الإيميل
# **مقفولة** (`ready()` بتتطلّب الاتنين)، وملف بصلاحية 644، ومفيش ولا رسالة
# خطأ — اللي بيشغّله يشوف عنوان «— Resend —» وبس.
# و`sed -n s///p` بترجّع صفرًا سواء لقت أو ملقتش، فمفيش فشل تاني من هنا.
#
# وبتشيل التعليق اللي بعد القيمة لأن `.env.production.example` فيه
# `DOMAIN=example.com   # شرح` — ومن غير الشيل ده نصّ التعليق بيدخل جوه المرسِل.
envv() {
  sed -n "s/^$1=//p" .env.production 2>/dev/null | head -1 \
    | sed -e 's/[[:space:]]\{1,\}#.*$//' -e 's/[[:space:]]*$//'
}
DOMAIN=$(envv DOMAIN)
set_kv() {
  python3 - "$1" "$2" <<'PY'
import sys,re
k,v=sys.argv[1],sys.argv[2]
p='.env.production'; s=open(p).read()
s=re.sub(rf'^{re.escape(k)}=.*$', lambda m: f"{k}={v}", s, flags=re.M) if re.search(rf'^{re.escape(k)}=', s, re.M) else s+("\n" if not s.endswith("\n") else "")+f"{k}={v}\n"
open(p,'w').write(s)
PY
}
# 🔴 بنقرا من `/dev/tty` لما يكون فيه طرفية: `read` العادية جوه لصق متعدد
# السطور **بتبلع السطور اللي بعدها** (درس ١٦ أكتوبر)، فالسرّ يطلع مبهدلًا أو
# فاضيًا — حصل فعلًا مع `set-sms-keys.sh`. ولو مفيش طرفية (اختبار) بنرجع لـstdin،
# والاختبار بيشغّل السكربت بـ`setsid` عشان الفرع ده يبقى محدَّدًا مش بالصدفة.
_rd() { # $1 = الأعلام، $2 = اسم المتغيّر
  if (exec 3</dev/tty) 2>/dev/null; then read "$1" "$2" < /dev/tty; else read "$1" "$2"; fi
}
ask()  { local v=""; printf '%s: ' "$1" >&2; _rd -r v || true; echo "$v"; }
asks() { local v=""; printf '%s (مش هيظهر وانتي بتكتبي، Enter لتخطّيه): ' "$1" >&2; _rd -rs v || true; echo >&2; echo "$v"; }

echo "— Resend (إيميل) —"
r=$(asks 'RESEND_KEY (بيبدأ بـ re_)')
if [ -n "$r" ]; then
  set_kv RESEND_KEY "$r"
  # 🔴 الافتراضي هو **المرسِل الشغّال حاليًا** مش `no-reply@$DOMAIN`.
  # السبب (اتكشف ٢٢ أكتوبر ٢٠٢٦): بعد الانتقال لـ`raachateg.com` بقى `DOMAIN`
  # هو الدومين الجديد، واللي لسه **مش متحقَّق عند Resend**. فإعادة تشغيل
  # السكربت والضغط على Enter كانت بتحوّل المرسِل لدومين مرفوض، و**كل أكواد
  # التحقق تقف لكل المستخدمين** في سكوت. دلوقتي Enter = «سيبي اللي شغّال».
  CURF=$(envv EMAIL_FROM)
  DEF=${CURF:-Raa Chat <no-reply@$DOMAIN>}
  f=$(ask "EMAIL_FROM (Enter لإبقاء: $DEF)")
  NEWF=${f:-$DEF}
  set_kv EMAIL_FROM "$NEWF"
  echo "✅ Resend اتضبط"
  # 🔴 الحكم على **القيمة اللي اتكتبت** مش على «هل كتبتي حاجة بإيدك».
  # الشرط القديم كان `[ -n "$f" ]`، فحساب مالوش `EMAIL_FROM` أصلًا (وده بيحصل
  # لما Resend يتخطّى في `setup-env.sh` ويتضاف هنا بعدين) كان الضغط على Enter
  # فيه بيكتب `no-reply@$DOMAIN` — **دومين مش متحقَّق بالضرورة** — ويطبع
  # «✅ Resend اتضبط» **بلا أي تحذير**. وده بالظبط عطل ٢٢ أكتوبر: Resend بترفض
  # بـ٤٠٣ وكل أكواد التحقق تقف لكل المستخدمين في سكوت.
  if [ "$NEWF" != "$CURF" ]; then
    echo "⚠️ المرسِل اتغيّر — ودومينه لازم يكون Verified عند Resend وإلا كل"
    echo "   الأكواد تتوقف. الأضمن: bash scripts/set-email-from.sh '$NEWF'"
    echo "   (بيفحص الدومين، ويبعت إيميل حقيقي، وبيتراجع لوحده لو ماوصلش.)"
  fi
fi

echo "— Twilio (رسائل SMS) —"
t=$(asks 'TWILIO_SID (بيبدأ بـ AC)')
if [ -n "$t" ]; then
  set_kv TWILIO_SID "$t"
  set_kv TWILIO_TOKEN "$(asks 'TWILIO_TOKEN')"
  set_kv TWILIO_FROM "$(ask 'TWILIO_FROM (رقم بصيغة +1… أو Messaging Service SID بيبدأ بـ MG)')"
  echo "✅ Twilio اتضبط"
fi

chmod 600 .env.production
echo "— إعادة تشغيل الـ API (من غير إعادة بناء) —"
docker compose -f docker-compose.prod.yml --env-file .env.production up -d api
sleep 5
docker compose -f docker-compose.prod.yml --env-file .env.production logs --tail 6 api | sed 's/\(re_\|AC\)[A-Za-z0-9]\{6\}[A-Za-z0-9]*/\1••••••/g'
echo
echo "المضبوط دلوقتي:"
for k in RESEND_KEY EMAIL_FROM TWILIO_SID TWILIO_TOKEN TWILIO_FROM; do
  grep -qE "^$k=.+" .env.production && echo "  $k: ✅" || echo "  $k: —"
done
