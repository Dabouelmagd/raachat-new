#!/usr/bin/env python3
"""قراءة وكتابة مفاتيح ريموت واحد في `rclone.conf` — **بلا لمس أي ريموت تاني**.

    get <conf> <remote> <key>              → بيطبع القيمة (أو لا شيء)
    set <conf> <remote> <key> [<key> …]    → القيم من البيئة RCCONF_<KEY>

🔴 **ليه ملف مخصوص بدل `rclone config update`:** الأمر ده بياخد القيم في **سطر
الأوامر**، و`ps` بيعرض أوامر كل العمليات لكل مستخدمي السيرفر — والسيرفر مشترك
وفيه أتوميشن مشروع تاني بصلاحية root. فالقيم بتعدّي هنا في **البيئة** بدل argv.

🔴 **وليه تعديل مقطعي بدل `configparser`:** الأخير بيعيد كتابة الملف **كله** —
فبيشيل التعليقات، وبيعيد ترتيب المفاتيح، وبيلمس ريموتات مشاريع تانية في نفس
الملف (`homeme-offsite` موجود فعلًا). والقاعدة في المشروع إن أي شغل على السيرفر
المشترك مايلمسش مشروعًا تانيًا — فالتعديل هنا على **بايتات المقطع المطلوب
وحده**، والباقي بيتنسخ زي ما هو.

🔴 **وفيه فحص ذاتي بعد الكتابة:** بيعيد قراءة الملف ويتأكد إن (١) كل مقطع تاني
**مطابق بايت ببايت** للي كان، و(٢) المفاتيح المطلوبة بقت بقيمها فعلًا. من غيره
«الكتابة عدّت» مش دليل — وده بالظبط نوع العطل اللي بيتكشف بعد أسبوع.
"""
import os
import re
import sys


def split_sections(text):
    """بيرجّع [(اسم أو None للرأس, نصّ المقطع بالكامل بترويسته)] — بلا أي تطبيع."""
    out = []
    last = 0
    name = None
    for m in re.finditer(r"^\[([^\]\n]*)\][ \t]*$", text, re.M):
        out.append((name, text[last:m.start()]))
        name = m.group(1)
        last = m.start()
    out.append((name, text[last:]))
    return out


def get_key(body, key):
    m = re.search(r"^[ \t]*" + re.escape(key) + r"[ \t]*=[ \t]*(.*)$", body, re.M)
    return m.group(1).strip() if m else None


def set_key(body, key, value):
    pat = r"^[ \t]*" + re.escape(key) + r"[ \t]*=.*$"
    line = f"{key} = {value}"
    if re.search(pat, body, re.M):
        # lambda عشان الشرط المايلة في القيمة ماتتفسّرش كمرجع في الاستبدال
        return re.sub(pat, lambda _m: line, body, count=1, flags=re.M)
    # الإضافة بتدخل **قبل** الأسطر الفاضية اللي في آخر المقطع، عشان الفاصل اللي
    # بين الريموتات يفضل مكانه والفرق في الملف يبقى سطرًا واحدًا بس
    stripped = body.rstrip("\n")
    tail = body[len(stripped):] or "\n"
    return stripped + "\n" + line + tail


def main(argv):
    if len(argv) < 4:
        sys.exit("usage: rcloneconf.py get|set <conf> <remote> <key> [<key> ...]")
    mode, conf, remote = argv[1], argv[2], argv[3]
    keys = argv[4:]
    if not keys:
        sys.exit("no keys given")

    try:
        with open(conf, encoding="utf-8") as fh:
            text = fh.read()
    except OSError as exc:
        sys.exit(f"لا يمكن قراءة {conf}: {exc}")

    parts = split_sections(text)
    hit = [i for i, (name, _) in enumerate(parts) if name == remote]
    if not hit:
        # 3 مخصوص: «الريموت مش موجود» حالة مختلفة عن أي فشل تاني
        print(f"مفيش مقطع [{remote}] في {conf}", file=sys.stderr)
        return 3
    idx = hit[0]
    body = parts[idx][1]

    if mode == "get":
        for key in keys:
            val = get_key(body, key)
            if val is not None:
                print(val)
        return 0

    if mode != "set":
        sys.exit("mode must be get or set")

    want = {}
    for key in keys:
        env = "RCCONF_" + key.upper()
        if env not in os.environ:
            sys.exit(f"المتغيّر {env} مش مضبوط — القيم بتعدّي في البيئة مش في سطر الأوامر")
        want[key] = os.environ[env]
        if "\n" in want[key] or "\r" in want[key]:
            sys.exit(f"قيمة {key} فيها سطر جديد — ده بيكسر ملف الإعداد")

    new_body = body
    for key, val in want.items():
        new_body = set_key(new_body, key, val)
    parts[idx] = (remote, new_body)
    out = "".join(p for _, p in parts)

    with open(conf, "w", encoding="utf-8") as fh:
        fh.write(out)
    try:
        os.chmod(conf, 0o600)
    except OSError:
        pass

    # ── الفحص الذاتي: نعيد القراءة من القرص ونحكم على اللي اتكتب فعلًا ────────
    with open(conf, encoding="utf-8") as fh:
        back = fh.read()
    before = {n: b for n, b in split_sections(text)}
    after = {n: b for n, b in split_sections(back)}
    if set(before) != set(after):
        sys.exit("❌ عدد المقاطع اتغيّر — الكتابة اتلغت منطقيًا، راجعي النسخة الاحتياطية")
    for name in before:
        if name != remote and before[name] != after[name]:
            sys.exit(f"❌ المقطع [{name}] اتغيّر وهو مش بتاعنا — توقّفنا")
    got = after[remote]
    for key, val in want.items():
        if get_key(got, key) != val:
            sys.exit(f"❌ المفتاح {key} ما اتكتبش بقيمته")
    print("CONF-WRITTEN")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
