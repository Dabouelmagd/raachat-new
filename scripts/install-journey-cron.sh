#!/usr/bin/env bash
# بيثبّت الرحلة اليومية في /etc/cron.d/rachat-journey.
#
# ملف في `/etc/cron.d/` مش `crontab -`: السيرفر مشترك، و`crontab -` بيكتب فوق
# جدول المستخدم كله — فمشاريع تانية ممكن تضيع. والإلغاء بمسح الملف وبس.
#
# والمعاد ٣:٢٠ UTC (٥:٢٠ صباحًا بالقاهرة شتاءً) — **قبل** أي ضغط على السيرفر،
# وبعيد عن ٤:٤٠ UTC بتاعة النسخ على درايف عشان ما يتزاحموش على سيرفر ٤ جيجا.
# ⚠️ وكرون بياخد **ساعة السيرفر وهي UTC**، مش توقيت القاهرة (درس `cairo.ts`).
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=$(pwd)
CRON=/etc/cron.d/rachat-journey
LOG=/var/log/rachat-journey.log
AT="${AT:-20 3 * * *}"

[ "$(id -u)" = "0" ] || { echo "❌ لازم root — sudo bash scripts/install-journey-cron.sh"; exit 1; }
[ -f .env.production ] || { echo "❌ شغّلي السكربت من /opt/rachat"; exit 1; }

if ! grep -qE '^JOURNEY_PASSWORD=.+' .env.production; then
  echo "❌ حسابا الفحص مش متظبطين. شغّلي الأول:"
  echo "   bash scripts/daily-journey.sh --setup"
  exit 1
fi

cat > "$CRON" <<EOF
# الرحلة اليومية لرع شات — بتكتب النتيجة في .journey-last و monitor.sh بينبّه عليها
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$AT root cd $DIR && bash scripts/daily-journey.sh >> $LOG 2>&1
EOF
chmod 644 "$CRON"
touch "$LOG"; chmod 600 "$LOG"

echo "✅ اتثبّتت في $CRON"
echo "   الميعاد: $AT (UTC) · اللوج: $LOG"
echo "   الإلغاء: rm $CRON"
echo
echo "⚠️ والتثبيت مش دليل إن كرون بيشغّله فعلًا. للتأكد من غير ما تستني لبكرة:"
echo "   غيّري الميعاد لدقيقتين قدام، استني ٣ دقايق، اقري اللوج، ورجّعي الميعاد."
echo "   (نفس حيلة backup-to-drive — التفاصيل في docs/backup-offsite.md القسم ٦.)"
