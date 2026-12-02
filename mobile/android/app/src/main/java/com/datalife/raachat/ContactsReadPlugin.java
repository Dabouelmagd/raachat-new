package com.datalife.raachat;

import android.Manifest;
import android.content.ContentResolver;
import android.database.Cursor;
import android.provider.ContactsContract;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * قراءة جهات الاتصال بصلاحية READ_CONTACTS **وحدها**.
 *
 * 🔴 ليه إضافة محلية بدل `@capacitor-community/contacts` (اتكشف ٢ ديسمبر ٢٠٢٦ من
 * أول تجربة حقيقية على جهاز داليا): إضافة المجتمع بتعلن اسم صلاحية واحد بيلمّ
 * READ_CONTACTS **و**WRITE_CONTACTS مع بعض:
 *
 *   permissions = { @Permission(strings = { READ_CONTACTS, WRITE_CONTACTS }, alias = "contacts") }
 *
 * وCapacitor في `Bridge.getPermissionStates` بيقول بالحرف: «الصلاحيات اللي ليها نفس
 * الاسم لازم تكون كلها متحققة، وإلا كلها بتفشل»، و`Bridge.validatePermissions` بيرفض
 * النداء من أصله بـ«Missing the following permissions in AndroidManifest.xml». فمانيفست
 * فيه READ وحدها = **الإضافة مستحيل تشتغل**، والرفض بيوصل للواجهة كخطأ نصّه مش
 * "denied" فكان بيطلّع رسالة بتلوم الجهاز والمتصفح — وهما سليمان.
 *
 * وإعلان WRITE_CONTACTS كان بيحلّها بسطر واحد، ومارضيناهوش: إحنا عمرنا ما بنكتب في
 * جهات الاتصال، وجوجل بتلغي الكتابة المباشرة بالصلاحية دي في إصدار أندرويد الجايّ،
 * وسياسة جهات الاتصال الجديدة (٢٧ يناير ٢٠٢٧) بتضيّق على الصلاحيات الحساسة. فنطلب
 * بالظبط اللي نستخدمه، ولا حرف زيادة.
 *
 * **والاسم `Contacts` عقد مع الواجهة** — `capPlugin("Contacts")` في
 * `src/mobile/capPlugin.ts` بيسجّل بالاسم ده، فتغييره هنا بيخلّي جهات الاتصال
 * تبان «غير مدعومة» في سكوت. محمي باختبار.
 *
 * **وشكل الرد عقد كمان**: `{ contacts: [ { name: { display }, phones: [ { number } ] } ] }`
 * — ده بالظبط اللي `readDeviceContacts` في `src/contacts/device.ts` بيقراه، فهو مطابق
 * لشكل إضافة المجتمع عشان كود الواجهة مايتغيّرش.
 */
@CapacitorPlugin(
    name = "Contacts",
    permissions = { @Permission(strings = { Manifest.permission.READ_CONTACTS }, alias = "contacts") }
)
public class ContactsReadPlugin extends Plugin {

    /** القراءة على خيط لوحده — دفتر عناوين كبير بيجمّد الواجهة على الخيط الرئيسي */
    private final ExecutorService io = Executors.newSingleThreadExecutor();

    private boolean granted() {
        return getPermissionState("contacts") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void getContacts(PluginCall call) {
        if (!granted()) {
            requestPermissionForAlias("contacts", call, "contactsPermissionCallback");
            return;
        }
        read(call);
    }

    @PermissionCallback
    private void contactsPermissionCallback(PluginCall call) {
        // 🔴 النصّ `denied` عقد مع الواجهة: `readDeviceContacts` بيفرّق بيه بين
        // «المستخدم رفض» (الحل: إعدادات الجهاز) و«حاجة تانية بوّظت» (الحل مختلف).
        // أي نصّ تاني هنا بيخلّي الرفض يتقرا كعطل مجهول.
        if (!granted()) {
            call.reject("denied");
            return;
        }
        read(call);
    }

    private void read(final PluginCall call) {
        io.execute(
            new Runnable() {
                @Override
                public void run() {
                    Cursor c = null;
                    try {
                        ContentResolver cr = getContext().getContentResolver();
                        c = cr.query(
                            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                            new String[] {
                                ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME_PRIMARY,
                                ContactsContract.CommonDataKinds.Phone.NUMBER
                            },
                            null,
                            null,
                            null
                        );

                        // جهة اتصال واحدة بأكتر من رقم = مدخل واحد بأرقامه، مش مدخل
                        // لكل رقم — عشان الاسم مايتكرّرش في قايمة الأصدقاء.
                        Map<String, JSObject> entries = new LinkedHashMap<>();
                        Map<String, JSArray> phones = new LinkedHashMap<>();

                        if (c != null) {
                            while (c.moveToNext()) {
                                String id = c.getString(0);
                                String name = c.getString(1);
                                String number = c.getString(2);
                                if (number == null || number.trim().isEmpty()) {
                                    continue;
                                }
                                if (id == null) {
                                    id = number;
                                }
                                JSArray list = phones.get(id);
                                if (list == null) {
                                    list = new JSArray();
                                    phones.put(id, list);
                                    JSObject display = new JSObject();
                                    display.put("display", (name == null || name.trim().isEmpty()) ? number : name);
                                    JSObject entry = new JSObject();
                                    entry.put("name", display);
                                    entry.put("phones", list);
                                    entries.put(id, entry);
                                }
                                JSObject phone = new JSObject();
                                phone.put("number", number);
                                list.put(phone);
                            }
                        }

                        JSArray out = new JSArray();
                        for (JSObject entry : entries.values()) {
                            out.put(entry);
                        }
                        JSObject ret = new JSObject();
                        ret.put("contacts", out);
                        call.resolve(ret);
                    } catch (Exception e) {
                        // نصّ صريح عشان الواجهة تعرضه بدل ما تخمّن سببًا
                        call.reject("read_failed: " + e.getMessage());
                    } finally {
                        if (c != null) {
                            c.close();
                        }
                    }
                }
            }
        );
    }
}
