package com.datalife.raachat;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * 🔴 `registerPlugin` **قبل** `super.onCreate` — والترتيب هو المعنى مش تفصيلة:
     * `BridgeActivity.onCreate` بينتهي بـ`load()` اللي **بيبني الجسر** من
     * `bridgeBuilder`، و`registerPlugin` مابتعملش غير إنها تضيف للـbuilder ده. فأي
     * نداء بعد `super.onCreate` بيضيف لـbuilder اتستهلك خلاص — الإضافة **مش**
     * بتتسجّل، ومفيش ولا خطأ: `capPlugin("Contacts")` بترجّع `undefined` وجهات
     * الاتصال تبان «غير مدعومة» على جهاز كل حاجة فيه سليمة.
     *
     * والإضافات الجايّة من npm مالهاش علاقة بده — `PluginManager` بيحمّلها من
     * `capacitor.plugins.json` لوحده. السطر ده للإضافات اللي كودها في الريبو.
     */
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ContactsReadPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
