#!/usr/bin/env bash
# بيحطّ `client_id` خاص بينا لرفع النسخ الاحتياطية على جوجل درايف.
#
#   على السيرفر:  cd /opt/rachat && bash scripts/set-drive-client.sh
#   اطمّني بس:    bash scripts/set-drive-client.sh --check     (مابيكتبش حاجة)
#
# 🔴 **ليه ده لازم:** الربط الحالي اتعمل بـ`rclone authorize` بلا `client_id`،
# يعني على **مشروع rclone المشترك** (رقمه `202264815644` ظاهر في لوج الرفض) —
# فإحنا بنتشارك حصة واحدة مع كل مستخدمي rclone في العالم، والرفض `403 Quota
# exceeded … Requests per minute` اللي ضرب ١٤ نوفمبر **خارج سيطرتنا تمامًا**.
# وتوثيق rclone بيقول إن المفتاح المشترك ده «بيتشال وهيبطّل يشتغل خلال ٢٠٢٦» —
# ولما يتشال الرفع الخارجي **بيقف بالكامل** مش بيتهته.
#
# 🔴 **والسرّ مابيتعرضش ومابيدخلش سطر الأوامر:** بيتلزق في خانة مخفية، وبيعدّي
# للأدوات في **بيئة** العملية. `ps` بيعرض أوامر كل العمليات لكل مستخدمي السيرفر
# المشترك — وفيه أتوميشن مشروع تاني بصلاحية root عليه. ده درس توكن rclone نفسه
# (٢١ أكتوبر): تحذير «متبعتيهولي» جنب ناتج فيه سرّ **مابيكفيش**.
#
# 🔴 **وفخّ بيضرب بعد ساعة بالظبط:** التوكن القديم اتعمل بالمفتاح المشترك، فهو
# **مايشتغلش** مع `client_id` جديد. ولو كتبنا المفتاح الجديد وسِبنا التوكن القديم،
# أول نداء بيعدّي (التوكن لسه صالح) وأول **تجديد** بعد ساعة بيفشل بـ
# `unauthorized_client` — عطل بيبان بعد ما تكوني قفلتي الشباك وقلتي تمام. عشان
# كده السكربت بيجيب توكنًا جديدًا، **وبيزوّد تاريخ انتهائه للماضي قبل الفحص**
# فالتجديد يحصل في نفس اللحظة بدل ما يستنى ساعة: فحص إيجابي على الفخّ نفسه.
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE="${RCLONE_REMOTE:-rachat-drive}"
FOLDER="${DRIVE_FOLDER:-raachat-backups}"
SCOPE="drive.file"
CONFHELP=scripts/lib/rcloneconf.py

command -v rclone >/dev/null || { echo "❌ rclone مش مثبّت — الخطوات في docs/backup-offsite.md"; exit 1; }
command -v python3 >/dev/null || { echo "❌ python3 مش موجود"; exit 1; }
[ -f "$CONFHELP" ] || { echo "❌ مفيش $CONFHELP"; exit 1; }

CONF="${RCLONE_CONFIG:-$(rclone config file 2>/dev/null | tail -1)}"
[ -n "$CONF" ] && [ -f "$CONF" ] || { echo "❌ ملقيتش ملف إعداد rclone — شغّلي الربط الأول (docs/backup-offsite.md)"; exit 1; }

conf_get() { python3 -I "$CONFHELP" get "$CONF" "$REMOTE" "$1" 2>/dev/null || true; }

# ── قراءة الحالة: الريموت موجود أصلًا؟ ───────────────────────────────────────
if ! python3 -I "$CONFHELP" get "$CONF" "$REMOTE" type >/dev/null 2>&1; then
  echo "❌ مفيش ريموت اسمه '$REMOTE' في $CONF — شغّلي الربط الأول (docs/backup-offsite.md)."
  exit 1
fi

CUR_ID=$(conf_get client_id)

# ── --check: الحالة الحقيقية بلا كتابة ولا نداء بيغيّر حاجة ──────────────────
if [ "${1:-}" = "--check" ]; then
  echo "الريموت: $REMOTE   ·   المجلد: $FOLDER"
  if [ -n "$CUR_ID" ]; then
    echo "✅ client_id خاص متضبط (${#CUR_ID} حرف)"
  else
    echo "⚠️ client_id **مش** متضبط — يعني إحنا على مشروع rclone المشترك."
    echo "   النتيجة: حصة مشتركة مع كل مستخدمي rclone، ورفض 403 خارج سيطرتنا،"
    echo "   والمفتاح المشترك نفسه بيتشال خلال ٢٠٢٦ فالرفع هيقف بالكامل."
  fi
  echo "↪ فحص الوصول لدرايف…"
  if OUT=$(rclone lsd "$REMOTE:" 2>&1); then
    echo "✅ الوصول شغّال"
    # النطاق محصور = التطبيق مايشوفش غير ملفاته. غير فاضي = الحصر مش شغّال.
    if [ -z "$(printf '%s' "$OUT" | tr -d '[:space:]')" ]; then
      echo "✅ النطاق لسه محصورًا ($SCOPE) — مفيش ولا مجلد تاني من درايف باين"
    else
      echo "🔴 النطاق **مش** محصور — التطبيق شايف مجلدات تانية في درايف. راجعي docs/backup-offsite.md القسم ٢."
    fi
    echo "عدد النسخ في $FOLDER: $({ rclone lsf "$REMOTE:$FOLDER" 2>/dev/null || true; } | grep -c . || true)"
  else
    echo "❌ مابيوصلش لدرايف — الرفع الخارجي واقف دلوقتي."
  fi
  exit 0
fi

[ "${1:-}" = "" ] || { echo "❌ معامل مش معروف: $1   (المتاح: --check)"; exit 1; }

grep -qE '^BACKUP_KEY=.+' .env.production 2>/dev/null \
  || echo "⚠️ BACKUP_KEY مش متضبط — الرفع نفسه مش شغّال أصلًا. ده مابيمنعش الضبط، بس راجعي docs/backup-offsite.md بعده."

# ── الخانات المخفية ──────────────────────────────────────────────────────────
# بنقرا من /dev/tty لما يكون فيه طرفية: `read` العادية جوه لصق متعدد السطور
# بتبلع السطور اللي بعدها (درس ١٦ أكتوبر). ولو مفيش طرفية (اختبار) بنرجع لـstdin
# — والاختبار بيشغّل السكربت بـ`setsid` عشان الفرع ده يبقى محدَّدًا مش بالصدفة.
ask() { # $1 = نصّ السؤال، $2 = اسم المتغيّر، $3 = hide لو مخفي
  printf '%s' "$1"
  local _flags=-r
  [ "${3:-}" = hide ] && _flags=-rs
  if (exec 3</dev/tty) 2>/dev/null; then read $_flags "$2" < /dev/tty; else read $_flags "$2"; fi
  [ "${3:-}" = hide ] && echo
  return 0
}

cat <<'EOF'
من console.cloud.google.com بنفس حساب درايف:
  1) مشروع جديد (أي اسم)
  2) APIs & Services ← Library ← Google Drive API ← Enable
  3) OAuth consent screen: External، واسم التطبيق وإيميل الدعم — ومتحطّيش لوجو
  4) Data Access: نطاق واحد بس — drive.file ومفيش غيره
  5) Publish app ← In production   (في Testing التفويض بينتهي كل ٧ أيام)
  6) Credentials ← Create credentials ← OAuth client ID ← Desktop app

🔴 انسخي القيمتين **بالعين من الصفحة**. متلزقيش أي حاجة من المتصفح في الشِل،
   ومتبعتيهمش في أي شات.

EOF

ask "Client ID: " CID
[ -n "${CID:-}" ] || { echo "❌ مفيش قيمة"; exit 1; }
case "$CID" in
  *.apps.googleusercontent.com) ;;
  *) echo "❌ ده مش شكل Client ID — المفروض ينتهي بـ.apps.googleusercontent.com"; exit 1 ;;
esac

ask "Client secret (مش هيظهر): " CSEC hide
[ -n "${CSEC:-}" ] || { echo "❌ مفيش قيمة"; exit 1; }
case "$CSEC" in
  *[[:space:]]*) echo "❌ السرّ فيه مسافة — غالبًا اتلزق ناقص أو بزيادة"; exit 1 ;;
esac
[ "${#CSEC}" -ge 20 ] || { echo "❌ السرّ قصير أوي (${#CSEC} حرف) — غالبًا ناقص"; exit 1; }
case "$CSEC" in
  GOCSPX-*) ;;
  *) echo "⚠️ السرّ مش مبتدي بـGOCSPX- — ده شكل جوجل الحالي. كمّلي لو انتي متأكدة إنه صح." ;;
esac

[ "$CID" = "$CUR_ID" ] && echo "ℹ️ نفس client_id الحالي — هنجدّد التوكن برضه عشان نتأكد إنه متسق معاه."

# ── التوكن: لازم جديد بالمفتاح الجديد ────────────────────────────────────────
cat <<EOF

↪ دلوقتي الموافقة. rclone هيطلّع **لينك** — افتحيه في متصفح الماك ووافقي بنفس
   حساب درايف. الصفحة هترجّعك على 127.0.0.1 بتاع **السيرفر**، فلازم تكوني داخلة
   بنفق SSH، يعني اتصالك يبقى كده:  ssh -L 53682:localhost:53682 root@<السيرفر>
   لو مش داخلة بالنفق، سيبي الموافقة تفشل واللي بعدها هيسألك تلزقي التوكن.

EOF

set +e
TOKOUT=$(RCLONE_DRIVE_CLIENT_ID="$CID" RCLONE_DRIVE_CLIENT_SECRET="$CSEC" \
         rclone authorize drive --drive-scope="$SCOPE" --auth-no-open-browser)
AUTHRC=$?
set -e

TOK=$(printf '%s' "$TOKOUT" | grep -o '{"access_token".*}' | head -1 || true)
unset TOKOUT

if [ -z "$TOK" ]; then
  echo
  echo "⚠️ ماقدرتش آخد التوكن من الموافقة (كود $AUTHRC)."
  echo "   لو عملتيها على الماك بإيدك، الصقي سطر الـJSON اللي rclone طلّعه:"
  ask "التوكن (مش هيظهر): " TOK hide
  TOK=$(printf '%s' "$TOK" | grep -o '{"access_token".*}' | head -1 || true)
  [ -n "$TOK" ] || { echo "❌ ده مش توكن — **مفيش حاجة اتغيّرت** والرفع زي ما كان."; exit 1; }
fi

# تاريخ الانتهاء بيتزوّد للماضي عشان أول نداء يجدّد فورًا — ده اللي بيكشف
# عدم اتساق المفتاح مع التوكن دلوقتي بدل بعد ساعة.
TOK=$(RCCONF_TOKEN="$TOK" python3 -I -c '
import json, os, sys
t = json.loads(os.environ["RCCONF_TOKEN"])
if "refresh_token" not in t or not t["refresh_token"]:
    sys.exit("❌ التوكن مافيهوش refresh_token — التجديد مستحيل، فالرفع هيقف بعد ساعة")
t["expiry"] = "2000-01-01T00:00:00Z"
print(json.dumps(t, separators=(",", ":")))
')

# ── الكتابة بنسخة احتياطية ───────────────────────────────────────────────────
BAK="$CONF.rachat.bak"
cp "$CONF" "$BAK"
restore() { mv "$BAK" "$CONF"; chmod 600 "$CONF" 2>/dev/null || true; }

if ! RCCONF_CLIENT_ID="$CID" RCCONF_CLIENT_SECRET="$CSEC" RCCONF_TOKEN="$TOK" \
     python3 -I "$CONFHELP" set "$CONF" "$REMOTE" client_id client_secret token; then
  echo "❌ الكتابة فشلت — بنرجّع الإعداد زي ما كان."
  restore; exit 1
fi

# ── الفحص الإيجابي: كتابة وقراءة ومطابقة وحذف بالمفتاح الجديد ───────────────
echo "↪ فحص إيجابي: رفع ملف تجربة وقراءته ومطابقته وحذفه…"
PROBE="$FOLDER/.client-probe-$(date -u '+%Y%m%d-%H%M%S')-$$"
NONCE="rachat-client-probe $(date -u '+%FT%TZ') $$"
ok=1
printf '%s' "$NONCE" | rclone rcat "$REMOTE:$PROBE" || ok=0
if [ "$ok" = 1 ]; then
  BACK=$(rclone cat "$REMOTE:$PROBE" 2>/dev/null || true)
  [ "$BACK" = "$NONCE" ] || { echo "❌ الملف رجع مختلفًا عن اللي اترفع"; ok=0; }
fi
rclone deletefile "$REMOTE:$PROBE" >/dev/null 2>&1 || true

if [ "$ok" != 1 ]; then
  echo "❌ الفحص فشل بالمفتاح الجديد — بنرجّع الإعداد القديم والرفع يفضل شغّال."
  restore; exit 1
fi

# النطاق لسه محصورًا؟ ملف الإعداد الجديد لازم مايوسّعش الرؤية.
LSD=$(rclone lsd "$REMOTE:" 2>&1 || true)
if [ -n "$(printf '%s' "$LSD" | tr -d '[:space:]')" ]; then
  echo "🔴 النطاق اتوسّع — التطبيق بقى شايف مجلدات تانية في درايف. بنرجّع الإعداد القديم."
  restore; exit 1
fi

rm -f "$BAK"
echo "DRIVE-CLIENT-OK"
echo "✅ المفتاح الخاص اتضبط والتوكن اتجدّد والتجديد اتجرّب فعلًا."
echo "ℹ️ والتبعة المعروفة: drive.file بيربط الرؤية بالتطبيق، فالتطبيق الجديد"
echo "   **مايشوفش** النسخ اللي اترفعت بالمفتاح القديم. هي فاضلة في درايف"
echo "   وتتنزّل بالإيد، والسلسلة الجديدة بتكتمل خلال ١٤ يوم."
