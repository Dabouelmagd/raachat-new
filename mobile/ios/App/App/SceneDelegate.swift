import UIKit
import Capacitor

// 🔴 الملف ده موجود عشان التطبيق ما يقعش عند الإقلاع على iOS 26 وما فوق.
//
// أي تطبيق مبنيّ بـSDK بتاع iOS 26+ (إحنا على Xcode 27) لازم يتبنّى دورة حياة
// الـUIScene. اللي مابيتبنّاهاش بيموت لحظة الإقلاع بـEXC_BREAKPOINT جوّه
// `_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption` — مش تحذيرًا،
// قتلًا للعملية. وده بالظبط اللي حصل في بناء 2.1.2 (1) على آيفون حقيقي.
//
// وCapacitor 7 مافيهوش `SceneDelegateProxy` (اتضاف في Capacitor 8.5)، فالتوجيه
// هنا متعمول بالإيد على `ApplicationDelegateProxy` — وهي نفس اللي `AppDelegate`
// بينادیها، فمفيش سلوك جديد.
//
// ⚠️ ولو اتشال الملف ده أو اتشال تسجيله من `project.pbxproj`، التطبيق **بيرجع
// يقع عند الإقلاع** ومفيش حاجة في البناء بتقول كده — محمي بـ`iosBuild.test.ts`.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene,
               willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        // `UISceneStoryboardFile` في الـInfo.plist بيخلّي UIKit يبني النافذة
        // و`CAPBridgeViewController` من Main.storyboard قبل ما نوصل هنا — وده
        // نفس سلوك التطبيق قبل التعديل بالظبط. فبنبني نافذة بإيدينا **بس لو**
        // مابناهاش، عشان مانطلّعش نافذتين ومانغيّرش اللي شغّال.
        if window == nil {
            let newWindow = UIWindow(windowScene: windowScene)
            newWindow.rootViewController = CAPBridgeViewController()
            window = newWindow
            newWindow.makeKeyAndVisible()
        }
    }

    // مع الـscenes، iOS بيبطّل ينادي `application(_:open:options:)` و
    // `application(_:continue:restorationHandler:)` على الـAppDelegate وبيوصّل
    // الحدثين هنا بدلهما. فبنمرّرهما لنفس المستقبِل عشان الروابط تفضل شغّالة.
    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        guard let url = URLContexts.first?.url else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared,
                                                        continue: userActivity,
                                                        restorationHandler: { _ in })
    }
}
