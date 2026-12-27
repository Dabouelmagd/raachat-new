#!/usr/bin/env bash
# تقرير **قراءة بحتة** عن مساحة Docker على السيرفر المشترك: الصور بتاعة مين،
# وإيه الشغّال، وإيه اللي ينفع يتفضّى — عشان يتبعت لصاحب المشروع التاني.
#
#   على السيرفر:  cd /opt/rachat && bash scripts/docker-disk-report.sh
#
# 🔴 **مفيش فيه ولا أمر بيمسح.** مفيش `prune` ولا `rm` ولا `rmi` ولا `docker
#    system prune` — ولا حتى بفلتر. السبب إن السيرفر فيه مشاريع تانية وداتا
#    ناس تانية، والقرار مش قرارنا. محمي باختبار (`dockerDiskReport.test.ts`)
#    بيفشل على أي فعل مدمّر يتضاف هنا — وده بالظبط نوع «التحسين» اللي حد
#    مستعجل بيضيفه بسطر: سكربت تقرير بيبقى سكربت مسح، على قرص مشترك.
#
# وفيه حاجة لازم تتقال عن الأرقام: **طبقات Docker بتتشارك بين الصور**، فجمع
# أحجام الصور بالصفّ بيطلّع رقمًا **أكبر** من المساحة الحقيقية. فالأرقام
# المعتمدة هي بتاعة `docker system df` في القسم ٢، واللي بعده **ترتيب نسبي**
# بيقول مين الأتقل — مش فاتورة بالبايت.
# بلا `-e` **عن قصد**: ده تقرير وكل قسم فيه مستقل، فلو استعلام مارجّعش حاجة
# نطبع اللي بعده بدل ما نقف عند أول سطر فاضي. ومفيش هنا ✅ ولا حكم ينفع يتقرا
# نجاحًا لو قسم نقص — كل قسم بيطبع بياناته الخام واللي بيقرا بيشوف الناقص.
# وفحص الـdaemon فوق عشان الحالة الوحيدة اللي التقرير كله بيبقى بلا معنى فيها
# تطلع برسالة واضحة، مش ستة أقسام فاضية.
set -uo pipefail

command -v docker >/dev/null 2>&1 || { echo "docker not found"; exit 1; }
docker info >/dev/null 2>&1 || { echo "docker daemon not reachable"; exit 1; }

# بايتات → وحدة مقروءة. نفس أعتاب الـawk في القسم ٣ عشان الأرقام تتقارن.
human_bytes() {
  awk -v b="$1" 'BEGIN{
    if (b <= 0)           { print "-"; exit }
    if (b >= 1000000000)  { printf "%.2f GB\n", b / 1000000000; exit }
    if (b >= 1000000)     { printf "%.0f MB\n", b / 1000000; exit }
    printf "%.0f kB\n", b / 1000
  }'
}

echo "=== Docker disk report ==="
echo "host: $(hostname)"
echo "date: $(date -u '+%FT%T') UTC"
echo

echo "--- [1] filesystem ---"
df -h / || true
echo

echo "--- [2] docker totals (authoritative) ---"
docker system df || true
echo

# الصور اللي أي حاوية شغّالة أو واقفة بتستخدمها. الـID الكامل عشان المقارنة
# تبقى على نفس الشكل (`sha256:…`) اللي `docker images --no-trunc` بيطلّعه.
# وبتتمرّر لـawk **كمتغيّر** مش كملف مؤقت: كده السكربت مافيهوش ولا `rm` ولا
# `trap` — وادعاء «مفيش فيه حاجة بتمسح» يبقى حرفيًّا، مش «فيه rm بس على ملف
# مؤقت». السكربت ده هيتبعت لناس تانية، فأقل سطر مدمّر الشكل فيه عبء إثبات.
IN_USE=$(docker ps -a -q 2>/dev/null | xargs -r docker inspect --format '{{.Image}}' 2>/dev/null | sort -u || true)

TOTAL_IMAGES=$(docker images -q 2>/dev/null | sort -u | wc -l | tr -d ' ')
echo "--- [3] images by repository (${TOTAL_IMAGES} unique images) ---"
echo "note: layer sizes are shared between images, so the SIZE column"
echo "      over-states. Use section [2] for the real total."
echo
# العنوان بيتطبع هنا مش جوّه awk: الصفوف بتتفرز بـ`sort -r` على بادئة رقمية،
# والعنوان مالوش بادئة فكان بينزل **تحت** الجدول.
printf '%12s %12s %7s %7s  %s\n' "SIZE" "IN USE" "IMGS" "LIVE" "REPOSITORY"
docker images --no-trunc --format '{{.ID}}|{{.Repository}}|{{.Size}}' 2>/dev/null \
  | awk -F'|' -v used="$IN_USE" '
      function bytes(s,   n, u) {
        n = s + 0; u = s; sub(/^[0-9.]+ ?/, "", u);
        if (u == "B")  return n;
        if (u == "kB") return n * 1000;
        if (u == "MB") return n * 1000000;
        if (u == "GB") return n * 1000000000;
        if (u == "TB") return n * 1000000000000;
        return 0;
      }
      function human(b) {
        if (b <= 0)          return "-";
        if (b >= 1000000000) return sprintf("%.2f GB", b / 1000000000);
        if (b >= 1000000)    return sprintf("%.0f MB", b / 1000000);
        return sprintf("%.0f kB", b / 1000);
      }
      BEGIN { n = split(used, a, "\n"); for (i = 1; i <= n; i++) if (a[i] != "") u[a[i]] = 1 }
      !seen[$1]++ {
        b = bytes($3); r = $2; if (r == "<none>") r = "(untagged)";
        tot[r] += b; cnt[r]++;
        if ($1 in u) { live[r] += b; lcnt[r]++ }
      }
      END {
        for (r in tot) printf "%012d\t%12s %12s %7d %7d  %s\n", tot[r], human(tot[r]), human(live[r] + 0), cnt[r], lcnt[r] + 0, r;
      }' \
  | sort -r | cut -f2- || true
echo

echo "--- [4] our share (label=project=rachat) ---"
docker images --filter label=project=rachat --format '{{.Repository}}:{{.Tag}}  {{.Size}}' 2>/dev/null || true
echo "dangling ours: $(docker images -q -f dangling=true --filter label=project=rachat 2>/dev/null | wc -l | tr -d ' ')"
echo

echo "--- [5] untagged (dangling) images ---"
DANGLING=$(docker images -q -f dangling=true 2>/dev/null | sort -u || true)
echo "count: $(printf '%s\n' "$DANGLING" | grep -c . || true)"
echo
# اللي بياخد باله من الاسم بس مابيعرفش الصورة دي بتاعة مين — فبنطبع أول سطور
# البناء بتاعتها، وهي اللي بتسمّي المشروع (متغيّرات البيئة، أوامر npm/yarn،
# المسارات). ده الطريق الموثَّق في CLAUDE.md لنسب أي صورة معلّقة لمشروعها.
if [ -n "$DANGLING" ]; then
  printf '%s\n' "$DANGLING" | head -12 | while read -r id; do
    [ -n "$id" ] || continue
    # 🔴 الحجم من `image inspect` مش من `docker images`: الصور المعلّقة اللي
    # BuildKit بيعملها (مانيفست وإثبات) **مابتظهرش في `docker images` أصلًا**
    # — عشان كده عدّ القسم ٢ أكبر من صفوف القسم ٣ — فالبحث جوّاها كان بيرجّع
    # فاضي ويطبع `?` على صورة موجودة وحجمها معروف.
    sz=$(docker image inspect "$id" --format '{{.Size}}' 2>/dev/null || true)
    if [ -n "$sz" ]; then sz=$(human_bytes "$sz"); else sz="?"; fi
    echo "  [$id] $sz"
    docker image history "$id" --no-trunc --format '{{.CreatedBy}}' 2>/dev/null \
      | grep -v '^#' | head -4 | cut -c1-150 | sed 's/^/      /' || true
    echo
  done
fi

echo "--- [6] running containers ---"
docker ps --format '{{.Names}}\t{{.Image}}\t{{.Status}}' 2>/dev/null || true
echo

# 🔴 **القسم ده هو اللي بيمسك العطل اللي باقي التقرير مابيشوفهوش.**
# عمود IMAGE اللي فيه ١٢ حرفًا ستّ‑عشريًا معناه إن الحاوية بتشاور على صورتها
# **بالمعرّف**. ولو الصورة دي بلا وسم، أي `prune` بيشيلها أول ما الحاوية تقف
# — والحاوية ماتقومش تاني إلا ببناء جديد. حصل فعلًا: `homeme-frontend` كانت
# كده يوم ٢٧ ديسمبر ٢٠٢٦ ونجت **بالصدفة** إنها كانت شغّالة وقت الـprune.
# والحكم هنا **بفحص فعلي** (`image inspect`) مش بالشكل: الحاوية ممكن تكون
# اتعملت بالمعرّف والصورة ليها وسم عادي، فكتابة «untagged» على الشكل وحده
# بتبقى ادعاءً كاذبًا.
echo "--- [7] containers referencing their image by id ---"
BY_ID=$(docker ps --format '{{.Names}}\t{{.Image}}' 2>/dev/null \
  | awk -F'\t' '$2 ~ /^[0-9a-f]{12}$/ {print $1 "\t" $2}' || true)
if [ -z "$BY_ID" ]; then
  echo "  none"
else
  printf '%s\n' "$BY_ID" | while IFS="$(printf '\t')" read -r cname cimg; do
    [ -n "$cimg" ] || continue
    tags=$(docker image inspect "$cimg" --format '{{join .RepoTags ","}}' 2>/dev/null || true)
    case "$tags" in
      ""|"<none>:<none>")
        echo "  $cname -> $cimg  UNTAGGED - any prune removes it once this container stops" ;;
      *)
        echo "  $cname -> $cimg  tagged: $tags" ;;
    esac
  done
fi
echo
echo "=== end of report (nothing was changed) ==="
