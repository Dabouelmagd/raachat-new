#!/usr/bin/env bash
# تشغيل جريدل مع إعادة محاولة على فشل **تنزيل التبعيات وحده**.
#
# السبب (٢ ديسمبر ٢٠٢٦): بناء الـAPK سقط مرتين ورا بعض بـ
# `Received status code 429 from server: Too Many Requests` من
# `repo.maven.apache.org` على كل تبعيات جريدل — ضغط على Maven Central من
# رنرات جيتهاب، **خارج سيطرتنا تمامًا** ومالوش علاقة بكودنا. والكاش في
# `setup-java` بيخلّي أغلب البناءات ماتلمسش Maven Central أصلًا، إنما أول
# بناء بعد أي تغيير في ملفات جريدل بيضرب عليه — فالاتنين لازم مع بعض.
#
# 🔴 وإعادة المحاولة على **العابر وحده** عن قصد: فشل حقيقي (خطأ ترجمة، سرّ
# ناقص، حارس سقط) **مابيتعادش** — إعادته بتاكل ٣ أضعاف الوقت و**بتخفي السبب
# الحقيقي ورا نفس الرسالة مكرّرة تلات مرات**. والسكربت بيطبع اللوج كامل في كل
# الحالات ويخرج بغير صفر لو فشل، فمفيش فشل بيتبلع (قاعدة الفحوص).
set -uo pipefail

LOG="${RUNNER_TEMP:-/tmp}/gradle-retry.log"
ATTEMPTS="${GRADLE_ATTEMPTS:-3}"

# بصمات الفشل العابر: ضغط على المستودع (429)، عطل مؤقت عنده (5xx)، أو انقطاع
# شبكة. و**مفيش 401/403 هنا** — دول فشل تصريح، إعادتهم بتضيّع وقت بلا أمل.
TRANSIENT='Received status code (429|5[0-9][0-9]) from server|Read timed out|Connection reset|Connection timed out|Network is unreachable'

ok=0
for i in $(seq 1 "$ATTEMPTS"); do
  if ./gradlew "$@" --no-daemon > "$LOG" 2>&1; then ok=1; break; fi
  if [ "$i" -lt "$ATTEMPTS" ] && grep -qE "$TRANSIENT" "$LOG"; then
    echo "::warning::محاولة $i سقطت على تنزيل التبعيات (عطل عابر في المستودع) — إعادة المحاولة بعد $((i * 60))ث"
    sleep $((i * 60))
    continue
  fi
  break
done

cat "$LOG"
if [ "$ok" != 1 ]; then
  echo "❌ جريدل فشل — إما بعد $ATTEMPTS محاولة على عطل عابر، أو من أول مرة على فشل حقيقي (شوفي اللوج فوق)"
  exit 1
fi
