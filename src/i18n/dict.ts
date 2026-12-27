// قاموس الصيني والفرنسي — المفتاح هو **النصّ الإنجليزي** اللي بيتبعت لـ t()/tr().
//
// 🔴 المفتاح الناقص مابيطلّعش خطأ: `translateEn` بترجّع الإنجليزي زي ما هو، فالمستخدم
// الصيني أو الفرنسي بيشوف إنجليزي **في سكوت**. عشان كده فيه حارس:
// `node scripts/check-i18n.mjs` بيستخرج كل نصّ بيوصل لـ t()/tr() ويفشل على أي واحد
// مالوش مدخل هنا ولا سبب مكتوب في `SKIP` جوّه السكربت. ومتشيليش مدخلًا بإيدك —
// الحارس مابيشوفش الناقص إلا من ناحية الكود، فالمفتاح الزيادة أرخص من الناقص.
//
// والمفتاح اللي فيه ${...} **قالب**: `translateEn` بتحوّله لـregex وبتنقل القيم،
// فالترجمة لازم تسيب نفس الـ${...} بالحرف.
//
// مرتَّب أبجديًا عشان الفرق في git يفضل مقروءًا.
export const DICT: Record<string, { zh?: string; fr?: string }> = {
 " and ": {
  "zh": " 和 ",
  "fr": " et "
 },
 "— you stay signed in on this device": {
  "zh": "——您将在此设备上保持登录",
  "fr": "— vous restez connecté sur cet appareil"
 },
 "— you'll be signed out when the app closes": {
  "zh": "——关闭应用后将退出登录",
  "fr": "— vous serez déconnecté à la fermeture de l'application"
 },
 ", ": {
  "zh": "、",
  "fr": ", "
 },
 "(edited)": {
  "zh": "（已编辑）",
  "fr": "(modifié)"
 },
 "+500 test credit (dev only)": {
  "zh": "+500 测试余额（仅开发环境）",
  "fr": "+500 crédit de test (développement uniquement)"
 },
 "🎉 Greeting sticker": {
  "zh": "🎉 祝福贴纸",
  "fr": "🎉 Sticker de vœux"
 },
 "🎤 Voice message": {
  "zh": "🎤 语音消息",
  "fr": "🎤 Message vocal"
 },
 "🏺 Pharaonic sticker": {
  "zh": "🏺 法老贴纸",
  "fr": "🏺 Sticker pharaonique"
 },
 "${done.fail} failed": {
  "zh": "${done.fail} 条发送失败",
  "fr": "Échec de l'envoi à ${done.fail}"
 },
 "${num(ADS_PER_DAY)} ads per day at scattered times — ${num(shownIdx.length)} shown today": {
  "zh": "每天 ${num(ADS_PER_DAY)} 条广告，随机时间展示——今天已展示 ${num(shownIdx.length)} 条",
  "fr": "${num(ADS_PER_DAY)} pubs par jour à des heures aléatoires — ${num(shownIdx.length)} affichées aujourd'hui"
 },
 "${people} voted": {
  "zh": "${people} 人已投票",
  "fr": "${people} ont voté"
 },
 "${res.results.length} ${res.results.length === 1 ? \"result\" : \"results\"} · ${res.tookMs} ms": {
  "zh": "${res.results.length} 条结果 · ${res.tookMs} 毫秒",
  "fr": "${res.results.length} résultat(s) · ${res.tookMs} ms"
 },
 "${total} votes": {
  "zh": "${total} 票",
  "fr": "${total} votes"
 },
 "10:42 AM": {
  "zh": "上午 10:42",
  "fr": "10:42"
 },
 "10% off electricity & water": {
  "zh": "电费和水费 9 折",
  "fr": "10 % de réduction sur électricité et eau"
 },
 "15% off your internet bill": {
  "zh": "网络账单 85 折",
  "fr": "15 % de réduction sur votre facture internet"
 },
 "2 hours ago": {
  "zh": "2 小时前",
  "fr": "il y a 2 heures"
 },
 "3 days ago": {
  "zh": "3 天前",
  "fr": "il y a 3 jours"
 },
 "3 days in Siwa, accommodation and transport included.": {
  "zh": "锡瓦 3 天，含住宿和交通。",
  "fr": "3 jours à Siwa, hébergement et transport inclus."
 },
 "30% off electronics": {
  "zh": "电子产品 7 折",
  "fr": "30 % de réduction sur l'électronique"
 },
 "4 people + drinks for EGP 249, for a limited time.": {
  "zh": "4 人 + 饮料仅 249 埃镑，限时优惠。",
  "fr": "4 personnes + boissons pour 249 EGP, durée limitée."
 },
 "5 hours ago": {
  "zh": "5 小时前",
  "fr": "il y a 5 heures"
 },
 "5% off mobile top-ups": {
  "zh": "手机充值 95 折",
  "fr": "5 % de réduction sur les recharges mobiles"
 },
 "9:15 AM": {
  "zh": "上午 9:15",
  "fr": "9:15"
 },
 "A ${ADULT_AGE}+ service": {
  "zh": "${ADULT_AGE} 岁以上服务",
  "fr": "Service réservé aux ${ADULT_AGE} ans et plus"
 },
 "A channel broadcasts: the owner posts, subscribers read and react — and nobody sees the other subscribers.": {
  "zh": "频道用于广播：所有者发布，订阅者阅读并回应——订阅者之间互相看不到。",
  "fr": "Une chaîne diffuse : le propriétaire publie, les abonnés lisent et réagissent — et personne ne voit les autres abonnés."
 },
 "A good place to discuss it: ${grp.doc.title}.": {
  "zh": "适合讨论的地方：${grp.doc.title}。",
  "fr": "Un bon endroit pour en discuter : ${grp.doc.title}."
 },
 "A matching offer: ${off.doc.title} with code ${off.doc.meta.split(\" \")[0]}.": {
  "zh": "匹配的优惠：${off.doc.title}，优惠码 ${off.doc.meta.split(\" \")[0]}。",
  "fr": "Offre correspondante : ${off.doc.title} avec le code ${off.doc.meta.split(\" \")[0]}."
 },
 "A temporary identity isn't linked to your account and is permanently deleted when you leave": {
  "zh": "临时身份不与你的账号关联，离开时会被永久删除",
  "fr": "Une identité temporaire n'est pas liée à votre compte et est supprimée définitivement quand vous partez"
 },
 "Abuse": {
  "zh": "辱骂",
  "fr": "Abus"
 },
 "Account": {
  "zh": "账号",
  "fr": "Compte"
 },
 "Active now": {
  "zh": "当前在线",
  "fr": "Actif maintenant"
 },
 "Active sessions": {
  "zh": "活跃会话",
  "fr": "Sessions actives"
 },
 "Ad": {
  "zh": "广告",
  "fr": "Pub"
 },
 "Ad ${k + 1}": {
  "zh": "广告 ${k + 1}",
  "fr": "Pub ${k + 1}"
 },
 "Add a phone number": {
  "zh": "添加手机号",
  "fr": "Ajouter un numéro de téléphone"
 },
 "Add option": {
  "zh": "添加选项",
  "fr": "Ajouter une option"
 },
 "Add photo": {
  "zh": "添加照片",
  "fr": "Ajouter une photo"
 },
 "Add story": {
  "zh": "添加动态",
  "fr": "Ajouter une story"
 },
 "Add your date of birth": {
  "zh": "填写您的出生日期",
  "fr": "Indiquez votre date de naissance"
 },
 "Ads": {
  "zh": "广告",
  "fr": "Publicités"
 },
 "Ads (review preview)": {
  "zh": "广告（预览审核）",
  "fr": "Publicités (aperçu de revue)"
 },
 "Ahmed": {
  "zh": "艾哈迈德",
  "fr": "Ahmed"
 },
 "Ahmed Fathy": {
  "zh": "艾哈迈德·法特希",
  "fr": "Ahmed Fathy"
 },
 "Ahmed: I uploaded the file to the group": {
  "zh": "艾哈迈德：我把文件上传到群里了",
  "fr": "Ahmed : j'ai mis le fichier dans le groupe"
 },
 "alerts messages groups calls": {
  "zh": "提醒 消息 群组 通话",
  "fr": "alertes messages groupes appels"
 },
 "Alexandria": {
  "zh": "亚历山大",
  "fr": "Alexandrie"
 },
 "Alexandrian": {
  "zh": "亚历山大风",
  "fr": "Alexandrin"
 },
 "All": {
  "zh": "全部",
  "fr": "Tout"
 },
 "Allow and sync contacts": {
  "zh": "允许并同步通讯录",
  "fr": "Autoriser et synchroniser les contacts"
 },
 "Allow multiple answers": {
  "zh": "允许多选",
  "fr": "Autoriser plusieurs réponses"
 },
 "Alright, see you tomorrow morning": {
  "zh": "好的，明天早上见",
  "fr": "D'accord, à demain matin"
 },
 "AM": {
  "zh": "上午",
  "fr": "AM"
 },
 "Aman Insurance": {
  "zh": "安曼保险",
  "fr": "Assurance Aman"
 },
 "Amount paid": {
  "zh": "已支付金额",
  "fr": "Montant payé"
 },
 "An hour ago": {
  "zh": "一小时前",
  "fr": "Il y a une heure"
 },
 "An intensive course with hands-on projects and a completion certificate.": {
  "zh": "含实战项目与结业证书的强化课程。",
  "fr": "Un cours intensif avec projets pratiques et certificat de fin de formation."
 },
 "and code": {
  "zh": "和验证码",
  "fr": "et le code"
 },
 "And coffee too ☕": {
  "zh": "再来点咖啡 ☕",
  "fr": "Et du café aussi ☕"
 },
 "And Raa Chat is intended for those aged ${ADULT_AGE} or over.": {
  "zh": "Raa Chat 仅面向 ${ADULT_AGE} 岁及以上的用户。",
  "fr": "Et Raa Chat s'adresse aux personnes âgées de ${ADULT_AGE} ans ou plus."
 },
 "And voice replies with playback speed": {
  "zh": "还有语音回复和播放速度",
  "fr": "Et les réponses vocales avec vitesse de lecture"
 },
 "Answer": {
  "zh": "回答",
  "fr": "Réponse"
 },
 "Any wallet balance is lost. Spend it before deleting.": {
  "zh": "钱包余额将会丢失，请在删除前使用完。",
  "fr": "Tout solde du portefeuille sera perdu. Dépensez-le avant la suppression."
 },
 "App language": {
  "zh": "应用语言",
  "fr": "Langue de l'application"
 },
 "App sounds": {
  "zh": "应用声音",
  "fr": "Sons de l'application"
 },
 "Apply": {
  "zh": "使用",
  "fr": "Appliquer"
 },
 "Arab Developers 👨‍💻": {
  "zh": "阿拉伯开发者 👨‍💻",
  "fr": "Développeurs arabes 👨‍💻"
 },
 "Ask a question": {
  "zh": "输入您的问题",
  "fr": "Posez votre question"
 },
 "Ask anything… “electricity bill”": {
  "zh": "随便问点什么…“电费”",
  "fr": "Posez une question… « facture d'électricité »"
 },
 "At the office": {
  "zh": "在办公室",
  "fr": "Au bureau"
 },
 "Attach": {
  "zh": "附加",
  "fr": "Joindre"
 },
 "Attachment": {
  "zh": "附件",
  "fr": "Pièce jointe"
 },
 "attachment file": {
  "zh": "附件文件",
  "fr": "fichier joint"
 },
 "Available to chat": {
  "zh": "可以聊天",
  "fr": "Disponible pour discuter"
 },
 "Avatar color": {
  "zh": "头像颜色",
  "fr": "Couleur de l'avatar"
 },
 "Back": {
  "zh": "返回",
  "fr": "Retour"
 },
 "Back to chats": {
  "zh": "返回聊天",
  "fr": "Retour aux discussions"
 },
 "Bedouin": {
  "zh": "贝都因风",
  "fr": "Bédouin"
 },
 "Bill": {
  "zh": "账单",
  "fr": "Facture"
 },
 "Bill amount": {
  "zh": "账单金额",
  "fr": "Montant de la facture"
 },
 "Bill payment and wallet top-up are being set up with a licensed payment partner, and are not available yet.": {
  "zh": "账单支付和钱包充值正在与持牌支付合作伙伴对接中，暂未开放。",
  "fr": "Le paiement de factures et la recharge du portefeuille sont en cours de mise en place avec un partenaire de paiement agréé et ne sont pas encore disponibles."
 },
 "Bills this month: ${limits.monthUsed} of ${limits.month} EGP": {
  "zh": "本月账单：${limits.monthUsed} / ${limits.month} 埃镑",
  "fr": "Factures ce mois-ci : ${limits.monthUsed} sur ${limits.month} EGP"
 },
 "Black & gold": {
  "zh": "黑金",
  "fr": "Noir et or"
 },
 "Blessed Friday": {
  "zh": "主麻吉庆",
  "fr": "Bon vendredi béni"
 },
 "Block sender": {
  "zh": "屏蔽发送者",
  "fr": "Bloquer l'expéditeur"
 },
 "Blocked users": {
  "zh": "已屏蔽的用户",
  "fr": "Utilisateurs bloqués"
 },
 "Book": {
  "zh": "预订",
  "fr": "Réserver"
 },
 "Book your trip": {
  "zh": "预订旅行",
  "fr": "Réservez votre voyage"
 },
 "Browsers can't display this type. Download it and open it with its app.": {
  "zh": "浏览器无法显示此类型。请下载后用相应应用打开。",
  "fr": "Le navigateur ne peut pas afficher ce type. Téléchargez-le et ouvrez-le avec son application."
 },
 "Bubble colour": {
  "zh": "气泡颜色",
  "fr": "Couleur des bulles"
 },
 "Business ideas and mutual support": {
  "zh": "商业点子与互助",
  "fr": "Idées d'affaires et entraide"
 },
 "By continuing you agree to the ": {
  "zh": "继续即表示您同意",
  "fr": "En continuant, vous acceptez "
 },
 "By continuing you agree to the Terms and Privacy Policy. Demo version: no message is actually sent.": {
  "zh": "继续即表示你同意条款和隐私政策。演示版：不会真正发送任何消息。",
  "fr": "En continuant, vous acceptez les Conditions et la Politique de confidentialité. Version démo : aucun message n'est réellement envoyé."
 },
 "By turning translation on you agree to send the text to be translated to the translation provider, Google Cloud Translation. Nothing is sent before you turn it on, and you can turn it off at any time.": {
  "zh": "开启翻译即表示您同意将待翻译的文本发送给翻译服务提供方 Google Cloud Translation。开启之前不会发送任何内容，您可以随时关闭。",
  "fr": "En activant la traduction, vous acceptez d'envoyer le texte à traduire au prestataire de traduction, Google Cloud Translation. Rien n'est envoyé avant l'activation, et vous pouvez la désactiver à tout moment."
 },
 "Cairo": {
  "zh": "开罗",
  "fr": "Le Caire"
 },
 "Call": {
  "zh": "通话",
  "fr": "Appel"
 },
 "Call declined": {
  "zh": "通话已挂断",
  "fr": "Appel refusé"
 },
 "Call ended": {
  "zh": "通话已结束",
  "fr": "Appel terminé"
 },
 "Call ringtone": {
  "zh": "来电铃声",
  "fr": "Sonnerie d'appel"
 },
 "Call ringtone · pick one": {
  "zh": "来电铃声 · 请选择",
  "fr": "Sonnerie d'appel · choisissez-en une"
 },
 "Calling...": {
  "zh": "呼叫中...",
  "fr": "Appel en cours..."
 },
 "Calls": {
  "zh": "通话",
  "fr": "Appels"
 },
 "Calls & messages when the app is closed": {
  "zh": "应用关闭时的通话和消息提醒",
  "fr": "Appels et messages lorsque l'application est fermée"
 },
 "Camera": {
  "zh": "相机",
  "fr": "Caméra"
 },
 "Camera off": {
  "zh": "摄像头已关闭",
  "fr": "Caméra désactivée"
 },
 "Camera with filters": {
  "zh": "带滤镜的相机",
  "fr": "Appareil photo avec filtres"
 },
 "Cancel": {
  "zh": "取消",
  "fr": "Annuler"
 },
 "Cancel recording": {
  "zh": "取消录音",
  "fr": "Annuler l'enregistrement"
 },
 "Cancel reply": {
  "zh": "取消回复",
  "fr": "Annuler la réponse"
 },
 "Capture": {
  "zh": "拍摄",
  "fr": "Capturer"
 },
 "Change email": {
  "zh": "更改邮箱",
  "fr": "Changer d'e-mail"
 },
 "change language arabic english": {
  "zh": "更改语言 阿拉伯语 英语",
  "fr": "changer la langue arabe anglais"
 },
 "Change number": {
  "zh": "更改号码",
  "fr": "Changer de numéro"
 },
 "Change password": {
  "zh": "修改密码",
  "fr": "Changer le mot de passe"
 },
 "Change photo": {
  "zh": "更换照片",
  "fr": "Changer la photo"
 },
 "Changed. Any other device signed into your account has been logged out.": {
  "zh": "已修改。登录您账户的其他设备已被登出。",
  "fr": "Modifié. Tout autre appareil connecté à votre compte a été déconnecté."
 },
 "Channel": {
  "zh": "频道",
  "fr": "Chaîne"
 },
 "Channel admin": {
  "zh": "频道管理",
  "fr": "Administration de la chaîne"
 },
 "Channel description": {
  "zh": "频道简介",
  "fr": "Description de la chaîne"
 },
 "Channel name": {
  "zh": "频道名称",
  "fr": "Nom de la chaîne"
 },
 "Channel not created, try again": {
  "zh": "频道未创建，请重试",
  "fr": "Chaîne non créée, réessayez"
 },
 "Channels": {
  "zh": "频道",
  "fr": "Chaînes"
 },
 "Characters": {
  "zh": "字符数",
  "fr": "Nombre de caractères"
 },
 "chat": {
  "zh": "聊天",
  "fr": "discussion"
 },
 "Chat": {
  "zh": "聊天",
  "fr": "Discussion"
 },
 "Chat appearance": {
  "zh": "聊天外观",
  "fr": "Apparence de la discussion"
 },
 "Chat messages": {
  "zh": "聊天消息",
  "fr": "Messages de discussion"
 },
 "Chat wallpaper": {
  "zh": "聊天背景",
  "fr": "Fond d'écran de la discussion"
 },
 "Chats": {
  "zh": "聊天",
  "fr": "Discussions"
 },
 "Check bill": {
  "zh": "查询账单",
  "fr": "Vérifier la facture"
 },
 "Child abuse or exploitation": {
  "zh": "虐待或剥削儿童",
  "fr": "Maltraitance ou exploitation d'enfants"
 },
 "Choose group members": {
  "zh": "选择群成员",
  "fr": "Choisir les membres du groupe"
 },
 "Chrome browser · Windows": {
  "zh": "Chrome 浏览器 · Windows",
  "fr": "Navigateur Chrome · Windows"
 },
 "Clear": {
  "zh": "清除",
  "fr": "Effacer"
 },
 "Close": {
  "zh": "关闭",
  "fr": "Fermer"
 },
 "Close ad": {
  "zh": "关闭广告",
  "fr": "Fermer la pub"
 },
 "Close poll": {
  "zh": "关闭投票",
  "fr": "Clôturer le sondage"
 },
 "Closed": {
  "zh": "已关闭",
  "fr": "Clôturé"
 },
 "Closest message: “${msg.doc.title}” (${msg.doc.sub}).": {
  "zh": "最相关的消息：“${msg.doc.title}”（${msg.doc.sub}）。",
  "fr": "Message le plus proche : « ${msg.doc.title} » (${msg.doc.sub})."
 },
 "Coding discussions and job opportunities": {
  "zh": "编程讨论与工作机会",
  "fr": "Discussions de code et offres d'emploi"
 },
 "Color": {
  "zh": "颜色",
  "fr": "Couleur"
 },
 "Color ${c}": {
  "zh": "颜色 ${c}",
  "fr": "Couleur ${c}"
 },
 "Community": {
  "zh": "社区规范",
  "fr": "Règles de la communauté"
 },
 "Composing the answer": {
  "zh": "正在生成回答",
  "fr": "Rédaction de la réponse"
 },
 "Confirm": {
  "zh": "确认",
  "fr": "Confirmer"
 },
 "Confirm and create the account": {
  "zh": "确认并创建账户",
  "fr": "Confirmer et créer le compte"
 },
 "Confirm password": {
  "zh": "确认密码",
  "fr": "Confirmer le mot de passe"
 },
 "Confirmation code": {
  "zh": "确认码",
  "fr": "Code de confirmation"
 },
 "Congratulations": {
  "zh": "恭喜恭喜",
  "fr": "Félicitations"
 },
 "connected devices sign out device": {
  "zh": "已连接设备 登出设备",
  "fr": "appareils connectés déconnecter un appareil"
 },
 "Connecting...": {
  "zh": "正在连接…",
  "fr": "Connexion…"
 },
 "Connection lost": {
  "zh": "连接已断开",
  "fr": "Connexion perdue"
 },
 "Connection to server encrypted (TLS)": {
  "zh": "与服务器的连接已加密 (TLS)",
  "fr": "Connexion au serveur chiffrée (TLS)"
 },
 "Contact": {
  "zh": "联系人",
  "fr": "Contact"
 },
 "Contact matching isn't available yet": {
  "zh": "通讯录匹配暂不可用",
  "fr": "La correspondance des contacts n'est pas encore disponible"
 },
 "Contact sync is available in the mobile app.": {
  "zh": "通讯录同步仅在手机应用中可用。",
  "fr": "La synchronisation des contacts est disponible dans l'application mobile."
 },
 "Contacts permission denied. Enable it in device settings.": {
  "zh": "没有通讯录权限。请在设备设置中开启。",
  "fr": "Autorisation d'accès aux contacts refusée. Activez-la dans les réglages de l'appareil."
 },
 "Continue": {
  "zh": "继续",
  "fr": "Continuer"
 },
 "Copied": {
  "zh": "已复制",
  "fr": "Copié"
 },
 "Copy": {
  "zh": "复制",
  "fr": "Copier"
 },
 "Cosmic Eye of Horus": {
  "zh": "宇宙荷鲁斯之眼",
  "fr": "Œil d'Horus cosmique"
 },
 "Could not close": {
  "zh": "关闭失败",
  "fr": "La clôture a échoué"
 },
 "Couldn't block, try later": {
  "zh": "屏蔽失败，请稍后再试",
  "fr": "Blocage impossible, réessayez plus tard"
 },
 "Couldn't connect (network)": {
  "zh": "无法连接（网络）",
  "fr": "Connexion impossible (réseau)"
 },
 "Couldn't delete the account": {
  "zh": "无法删除账户",
  "fr": "Impossible de supprimer le compte"
 },
 "Couldn't load": {
  "zh": "加载失败",
  "fr": "Chargement impossible"
 },
 "Couldn't load ads": {
  "zh": "无法加载广告",
  "fr": "Impossible de charger les publicités"
 },
 "Couldn't open the camera or microphone. Allow access in your device settings and try again.": {
  "zh": "无法打开相机或麦克风。请在设备设置中授予权限后重试。",
  "fr": "Impossible d'ouvrir la caméra ou le micro. Autorisez l'accès dans les réglages de l'appareil, puis réessayez."
 },
 "Couldn't open this image": {
  "zh": "无法打开此图片",
  "fr": "Impossible d'ouvrir cette image"
 },
 "Couldn't open, try again": {
  "zh": "打开失败，请重试",
  "fr": "Ouverture impossible, réessayez"
 },
 "Couldn't read contacts.": {
  "zh": "无法读取通讯录。",
  "fr": "Impossible de lire les contacts."
 },
 "Couldn't report, try later": {
  "zh": "举报失败，请稍后再试",
  "fr": "Signalement impossible, réessayez plus tard"
 },
 "Couldn't send the code": {
  "zh": "无法发送验证码",
  "fr": "Impossible d'envoyer le code"
 },
 "Couldn't start audio": {
  "zh": "无法启动音频",
  "fr": "Impossible de démarrer l'audio"
 },
 "Couldn't start the call": {
  "zh": "无法发起通话",
  "fr": "Impossible de démarrer l'appel"
 },
 "Couldn't start the microphone": {
  "zh": "无法启动麦克风",
  "fr": "Impossible de démarrer le micro"
 },
 "Create & join": {
  "zh": "创建并加入",
  "fr": "Créer et rejoindre"
 },
 "Create channel": {
  "zh": "创建频道",
  "fr": "Créer la chaîne"
 },
 "Create group": {
  "zh": "创建群组",
  "fr": "Créer le groupe"
 },
 "Create new group": {
  "zh": "创建新群组",
  "fr": "Créer un groupe"
 },
 "Current password": {
  "zh": "当前密码",
  "fr": "Mot de passe actuel"
 },
 "Custom": {
  "zh": "自定义",
  "fr": "Personnalisée"
 },
 "Customer number": {
  "zh": "客户编号",
  "fr": "Numéro client"
 },
 "Daily prayer times and remembrances": {
  "zh": "每日礼拜时间与赞词",
  "fr": "Horaires de prière et invocations du jour"
 },
 "dark light theme appearance": {
  "zh": "深色 浅色 主题 外观",
  "fr": "sombre clair thème apparence"
 },
 "Dark mode": {
  "zh": "深色模式",
  "fr": "Mode sombre"
 },
 "Dashboard": {
  "zh": "控制面板",
  "fr": "Tableau de bord"
 },
 "Data requests": {
  "zh": "数据请求",
  "fr": "Demandes de données"
 },
 "Date": {
  "zh": "日期",
  "fr": "Date"
 },
 "Date of birth": {
  "zh": "出生日期",
  "fr": "Date de naissance"
 },
 "Date of birth required: Raa Chat is for adults (18+).": {
  "zh": "需要填写出生日期：Raa Chat 仅面向成年人（18 岁及以上）。",
  "fr": "Date de naissance requise : Raa Chat est réservé aux adultes (18 ans et plus)."
 },
 "Dawn Hangout 🌙": {
  "zh": "黎明茶叙 🌙",
  "fr": "Veillée de l'aube 🌙"
 },
 "Decline": {
  "zh": "拒接",
  "fr": "Refuser"
 },
 "Deep AI search": {
  "zh": "AI 深度搜索",
  "fr": "Recherche IA approfondie"
 },
 "Delete": {
  "zh": "删除",
  "fr": "Supprimer"
 },
 "Delete account": {
  "zh": "删除账户",
  "fr": "Supprimer le compte"
 },
 "Delete account permanently": {
  "zh": "永久删除账户",
  "fr": "Supprimer définitivement le compte"
 },
 "Delete my account": {
  "zh": "永久删除账户",
  "fr": "Supprimer définitivement mon compte"
 },
 "Delete my account permanently": {
  "zh": "永久删除我的账户",
  "fr": "Supprimer définitivement mon compte"
 },
 "Deleting…": {
  "zh": "正在删除…",
  "fr": "Suppression…"
 },
 "Delivered": {
  "zh": "已送达",
  "fr": "Remis"
 },
 "Demo account for preview": {
  "zh": "预览用演示账号",
  "fr": "Compte de démonstration"
 },
 "demo code": {
  "zh": "演示验证码",
  "fr": "code de démonstration"
 },
 "Demo code:": {
  "zh": "演示验证码：",
  "fr": "Code de démo :"
 },
 "Demo PIN": {
  "zh": "演示 PIN",
  "fr": "PIN de démo"
 },
 "Demo receipt — not valid as proof of real payment": {
  "zh": "演示收据——不能作为真实付款凭证",
  "fr": "Reçu de démonstration — ne vaut pas preuve de paiement réel"
 },
 "Demo version": {
  "zh": "演示版",
  "fr": "Version démo"
 },
 "Demo version: no message is actually sent.": {
  "zh": "演示版本：不会实际发送消息。",
  "fr": "Version de démonstration : aucun message n'est réellement envoyé."
 },
 "Demo version: nothing is actually saved.": {
  "zh": "演示版本：不会实际保存。",
  "fr": "Version de démonstration : rien n'est réellement enregistré."
 },
 "Deselect all": {
  "zh": "取消全选",
  "fr": "Tout désélectionner"
 },
 "Desert Voice": {
  "zh": "沙漠之声",
  "fr": "Voix du désert"
 },
 "Design Team": {
  "zh": "设计团队",
  "fr": "Équipe design"
 },
 "Device": {
  "zh": "设备",
  "fr": "Appareil"
 },
 "Device notifications": {
  "zh": "设备通知",
  "fr": "Notifications de l'appareil"
 },
 "Digit ${i + 1}": {
  "zh": "第 ${i + 1} 位",
  "fr": "Chiffre ${i + 1}"
 },
 "Direct": {
  "zh": "私聊",
  "fr": "Privées"
 },
 "Direct chat": {
  "zh": "私聊",
  "fr": "Discussion privée"
 },
 "Direct sign-in, no second login": {
  "zh": "直接登录，无需再次登录",
  "fr": "Connexion directe, sans seconde identification"
 },
 "Discount": {
  "zh": "折扣",
  "fr": "Réduction"
 },
 "Discount applied: you saved ${fmt(d)} EGP": {
  "zh": "已使用折扣：你节省了 ${fmt(d)} 埃镑",
  "fr": "Réduction appliquée : vous avez économisé ${fmt(d)} EGP"
 },
 "Discount applied: you saved ${fmt(q.discount)} EGP": {
  "zh": "已应用折扣：您节省了 ${fmt(q.discount)} 埃镑",
  "fr": "Remise appliquée : vous avez économisé ${fmt(q.discount)} EGP"
 },
 "Discount code": {
  "zh": "优惠码",
  "fr": "Code promo"
 },
 "discount offers": {
  "zh": "折扣优惠",
  "fr": "offres de réduction"
 },
 "Discover channels": {
  "zh": "发现频道",
  "fr": "Découvrir des chaînes"
 },
 "Discover channels & create yours": {
  "zh": "发现频道并创建您自己的频道",
  "fr": "Découvrez des chaînes et créez la vôtre"
 },
 "Discover groups": {
  "zh": "发现群组",
  "fr": "Découvrir des groupes"
 },
 "Dismiss": {
  "zh": "隐藏",
  "fr": "Masquer"
 },
 "Dismiss reminder": {
  "zh": "隐藏提醒",
  "fr": "Masquer le rappel"
 },
 "Do you prefer the meeting online or at the office?": {
  "zh": "你们想线上开会还是在办公室？",
  "fr": "Préférez-vous la réunion en ligne ou au bureau ?"
 },
 "Done": {
  "zh": "完成",
  "fr": "Terminé"
 },
 "Done — next time sign in with your email and password, not a code.": {
  "zh": "完成——下次请使用电子邮件和密码登录，而不是验证码。",
  "fr": "Terminé — la prochaine fois, connectez-vous avec votre e-mail et votre mot de passe, pas avec un code."
 },
 "Download": {
  "zh": "下载",
  "fr": "Télécharger"
 },
 "Download my data": {
  "zh": "下载我的数据副本",
  "fr": "Télécharger une copie de mes données"
 },
 "Drag the photo to move it": {
  "zh": "拖动图片以移动",
  "fr": "Faites glisser la photo pour la déplacer"
 },
 "Drinking water company": {
  "zh": "自来水公司",
  "fr": "Société des eaux"
 },
 "Dunes": {
  "zh": "沙丘与金字塔",
  "fr": "Dunes et pyramides"
 },
 "e.g. 0225551234": {
  "zh": "例如 0225551234",
  "fr": "ex. 0225551234"
 },
 "e.g. 0233334444": {
  "zh": "例如 0233334444",
  "fr": "ex. 0233334444"
 },
 "e.g. 4821 9033 17": {
  "zh": "例如 4821 9033 17",
  "fr": "ex. 4821 9033 17"
 },
 "e.g. 5509127": {
  "zh": "例如 5509127",
  "fr": "ex. 5509127"
 },
 "e.g. 7730218": {
  "zh": "例如 7730218",
  "fr": "ex. 7730218"
 },
 "e.g. Ain Sokhna trip 🏖️": {
  "zh": "例如：阿因苏赫纳之旅 🏖️",
  "fr": "ex. Voyage à Aïn Sokhna 🏖️"
 },
 "e.g. PL-203391": {
  "zh": "例如 PL-203391",
  "fr": "ex. PL-203391"
 },
 "Edit": {
  "zh": "编辑",
  "fr": "Modifier"
 },
 "Edit photo": {
  "zh": "编辑图片",
  "fr": "Modifier la photo"
 },
 "Edited": {
  "zh": "编辑时间",
  "fr": "Modifié le"
 },
 "Edited after sending": {
  "zh": "发送后已编辑",
  "fr": "Modifié après l'envoi"
 },
 "EGP": {
  "zh": "埃镑",
  "fr": "EGP"
 },
 "EGP off": {
  "zh": "埃镑优惠",
  "fr": "EGP de réduction"
 },
 "Egypt Entrepreneurs 🚀": {
  "zh": "埃及创业者 🚀",
  "fr": "Entrepreneurs égyptiens 🚀"
 },
 "Egypt Jobs 💼": {
  "zh": "埃及招聘 💼",
  "fr": "Emplois en Égypte 💼"
 },
 "Eid Mubarak": {
  "zh": "开斋节快乐",
  "fr": "Aïd Moubarak"
 },
 "Electricity": {
  "zh": "电费",
  "fr": "Électricité"
 },
 "electricity bill": {
  "zh": "电费账单",
  "fr": "facture d'électricité"
 },
 "Electricity bill": {
  "zh": "电费账单",
  "fr": "Facture d'électricité"
 },
 "Electricity distribution company": {
  "zh": "电力公司",
  "fr": "Société de distribution d'électricité"
 },
 "Email": {
  "zh": "邮箱",
  "fr": "E-mail"
 },
 "Email me a code instead of a password": {
  "zh": "给我发送验证码，不用密码",
  "fr": "Envoyez-moi un code par e-mail au lieu d'un mot de passe"
 },
 "Emerald": {
  "zh": "祖母绿",
  "fr": "Émeraude"
 },
 "Emoji": {
  "zh": "表情",
  "fr": "Émoji"
 },
 "Emoji categories": {
  "zh": "表情分类",
  "fr": "Catégories d'emojis"
 },
 "Empty — join and start talking": {
  "zh": "空房间——加入并开始聊天",
  "fr": "Vide — rejoignez et lancez la conversation"
 },
 "End": {
  "zh": "结束",
  "fr": "Terminer"
 },
 "End all other sessions": {
  "zh": "结束所有其他会话",
  "fr": "Terminer toutes les autres sessions"
 },
 "Enter a name of at least two characters, with no objectionable words.": {
  "zh": "请输入至少两个字符的名称，且不含不当词语。",
  "fr": "Saisissez un nom d'au moins deux caractères, sans mots inappropriés."
 },
 "Enter the code from your email, then your new password, and press the button.": {
  "zh": "输入邮箱里的验证码，再输入新密码，然后点击按钮。",
  "fr": "Saisissez le code reçu par e-mail, puis votre nouveau mot de passe, et appuyez sur le bouton."
 },
 "Enter the code sent to your email.": {
  "zh": "请输入发送到您邮箱的验证码。",
  "fr": "Saisissez le code envoyé à votre adresse e-mail."
 },
 "Enter the code we sent you": {
  "zh": "输入我们发送给您的验证码",
  "fr": "Saisissez le code que nous vous avons envoyé"
 },
 "Enter the demo account": {
  "zh": "进入演示账号",
  "fr": "Entrer avec le compte de démo"
 },
 "Enter the verification code we sent you": {
  "zh": "输入我们发给你的验证码",
  "fr": "Saisissez le code de vérification envoyé"
 },
 "Enter your email and press Send me the code. A 6-digit code arrives; enter it and you're in — and if it's your first time, the account is created in the same step.": {
  "zh": "输入邮箱并点击「给我发送验证码」。您会收到 6 位验证码，输入后即可登录——如果是首次使用，账户也会在同一步骤中创建。",
  "fr": "Saisissez votre e-mail et appuyez sur « Envoyez-moi le code ». Un code à 6 chiffres arrive ; saisissez-le et vous êtes connecté — et si c'est votre première fois, le compte est créé dans la même étape."
 },
 "Enter your email and press the button; a code will arrive that lets you set a new password.": {
  "zh": "输入邮箱并点击按钮，您会收到一个用于设置新密码的验证码。",
  "fr": "Saisissez votre e-mail et appuyez sur le bouton ; un code arrivera pour définir un nouveau mot de passe."
 },
 "Enter your email and the password you set yourself. If you never set one, go back to code sign-in.": {
  "zh": "输入您的邮箱和自己设置的密码。如果从未设置过，请返回使用验证码登录。",
  "fr": "Saisissez votre e-mail et le mot de passe que vous avez défini. Si vous n'en avez jamais créé, revenez à la connexion par code."
 },
 "Enter your name and date of birth, then press Confirm. Your code is still valid — no need to request a new one.": {
  "zh": "输入您的姓名和出生日期，然后点击「确认」。您的验证码仍然有效——无需重新获取。",
  "fr": "Saisissez votre nom et votre date de naissance, puis appuyez sur « Confirmer ». Votre code est encore valide — inutile d'en demander un nouveau."
 },
 "Enter your PIN to confirm payment": {
  "zh": "输入 PIN 码确认支付",
  "fr": "Saisissez votre PIN pour confirmer le paiement"
 },
 "Everything new in phones and apps": {
  "zh": "手机与应用的最新资讯",
  "fr": "Toute l'actualité des téléphones et des applications"
 },
 "Everything new in the app": {
  "zh": "应用的最新动态",
  "fr": "Toutes les nouveautés de l'application"
 },
 "Faces": {
  "zh": "表情",
  "fr": "Visages"
 },
 "Failed": {
  "zh": "打开失败",
  "fr": "Échec de l'ouverture"
 },
 "Family meal at a special price 🍗": {
  "zh": "家庭套餐特价 🍗",
  "fr": "Repas en famille à prix spécial 🍗"
 },
 "Favorite": {
  "zh": "收藏",
  "fr": "Favoris"
 },
 "Favorites": {
  "zh": "收藏",
  "fr": "Favoris"
 },
 "Fayoum Dweller": {
  "zh": "法尤姆居民",
  "fr": "Habitant du Fayoum"
 },
 "Fellah": {
  "zh": "农家风",
  "fr": "Fellah"
 },
 "File": {
  "zh": "文件",
  "fr": "Fichier"
 },
 "File is larger than 10 MB": {
  "zh": "文件超过 10 MB",
  "fr": "Le fichier dépasse 10 Mo"
 },
 "Fill in all four and press the button — a one-time confirmation code will reach the email you entered.": {
  "zh": "填写全部四项并点击按钮——一次性确认码将发送到您填写的邮箱。",
  "fr": "Remplissez les quatre champs et appuyez sur le bouton — un code de confirmation à usage unique arrivera à l'e-mail saisi."
 },
 "Filter": {
  "zh": "筛选",
  "fr": "Filtrer"
 },
 "Filtered to ${interp.person}.": {
  "zh": "已按 ${interp.person} 筛选。",
  "fr": "Filtré sur ${interp.person}."
 },
 "Filters": {
  "zh": "滤镜",
  "fr": "Filtres"
 },
 "Find friends on Raa Chat": {
  "zh": "看看哪些好友已在 Raa Chat 上",
  "fr": "Trouvez vos amis sur Raa Chat"
 },
 "First post: the new update shipped today": {
  "zh": "第一条消息：新版本今天发布了",
  "fr": "Première publication : la nouvelle mise à jour est sortie aujourd'hui"
 },
 "First time: choose a 4-digit PIN for your wallet": {
  "zh": "首次使用：为您的钱包设置 4 位密码",
  "fr": "Première fois : choisissez un code à 4 chiffres pour votre portefeuille"
 },
 "Flip": {
  "zh": "翻转",
  "fr": "Retourner"
 },
 "Flip camera": {
  "zh": "切换摄像头",
  "fr": "Changer de caméra"
 },
 "Food": {
  "zh": "食物与饮品",
  "fr": "Nourriture et boissons"
 },
 "Football Fans ⚽": {
  "zh": "足球迷 ⚽",
  "fr": "Fans de foot ⚽"
 },
 "For accounts that have set a password": {
  "zh": "适用于已设置密码的账户",
  "fr": "Pour les comptes ayant défini un mot de passe"
 },
 "Forgot password": {
  "zh": "忘记密码",
  "fr": "Mot de passe oublié"
 },
 "Forgot password?": {
  "zh": "忘记密码？",
  "fr": "Mot de passe oublié ?"
 },
 "Forward": {
  "zh": "转发",
  "fr": "Transférer"
 },
 "Forward to…": {
  "zh": "转发到…",
  "fr": "Transférer à…"
 },
 "Found ${hits.length} results close to “${query}”.": {
  "zh": "找到 ${hits.length} 条与“${query}”相近的结果。",
  "fr": "${hits.length} résultats proches de « ${query} » trouvés."
 },
 "Friends": {
  "zh": "好友",
  "fr": "Amis"
 },
 "Friends & invite": {
  "zh": "好友与邀请",
  "fr": "Amis et invitations"
 },
 "From": {
  "zh": "来自",
  "fr": "De"
 },
 "Full translation needs the backend": {
  "zh": "完整翻译需要后端支持",
  "fr": "La traduction complète nécessite le backend"
 },
 "gas": {
  "zh": "燃气",
  "fr": "gaz"
 },
 "Gas": {
  "zh": "燃气费",
  "fr": "Gaz"
 },
 "Gestures": {
  "zh": "手势",
  "fr": "Gestes"
 },
 "Get well soon": {
  "zh": "早日康复",
  "fr": "Prompt rétablissement"
 },
 "Girls' Chat ☕": {
  "zh": "姐妹聊天 ☕",
  "fr": "Discussion entre filles ☕"
 },
 "Giza": {
  "zh": "吉萨",
  "fr": "Gizeh"
 },
 "Gold": {
  "zh": "金色",
  "fr": "Doré"
 },
 "Gold hieroglyphs": {
  "zh": "金色象形文字",
  "fr": "Hiéroglyphes dorés"
 },
 "Golden Eye of Horus": {
  "zh": "黄金荷鲁斯之眼",
  "fr": "Œil d'Horus doré"
 },
 "Good evening": {
  "zh": "晚上好",
  "fr": "Bonsoir"
 },
 "Good morning": {
  "zh": "早上好",
  "fr": "Bonjour"
 },
 "Good morning ☀️": {
  "zh": "早上好 ☀️",
  "fr": "Bonjour ☀️"
 },
 "Good morning from Cairo ☀️": {
  "zh": "开罗的早安 ☀️",
  "fr": "Bonjour du Caire ☀️"
 },
 "Good night": {
  "zh": "晚安",
  "fr": "Bonne nuit"
 },
 "Great, see you tomorrow 🙌": {
  "zh": "太好了，明天见 🙌",
  "fr": "Super, à demain 🙌"
 },
 "Greeting stickers": {
  "zh": "节日贴纸",
  "fr": "Stickers de circonstance"
 },
 "Greetings 🎉": {
  "zh": "节日 🎉",
  "fr": "Occasions 🎉"
 },
 "Grilled chicken": {
  "zh": "烤鸡",
  "fr": "Poulet grillé"
 },
 "group": {
  "zh": "群组",
  "fr": "groupe"
 },
 "Group": {
  "zh": "群组",
  "fr": "Groupe"
 },
 "Group members": {
  "zh": "群成员",
  "fr": "Membres du groupe"
 },
 "Group messages": {
  "zh": "群组消息",
  "fr": "Messages de groupe"
 },
 "Group name": {
  "zh": "群名称",
  "fr": "Nom du groupe"
 },
 "groups": {
  "zh": "群组",
  "fr": "groupes"
 },
 "Groups": {
  "zh": "群组",
  "fr": "Groupes"
 },
 "Happy birthday": {
  "zh": "生日快乐",
  "fr": "Joyeux anniversaire"
 },
 "Happy holiday": {
  "zh": "节日快乐",
  "fr": "Bonne fête"
 },
 "Happy new year": {
  "zh": "新年快乐",
  "fr": "Bonne année"
 },
 "Hearts": {
  "zh": "爱心",
  "fr": "Cœurs"
 },
 "Hide ad": {
  "zh": "隐藏广告",
  "fr": "Masquer la pub"
 },
 "Hide password": {
  "zh": "隐藏密码",
  "fr": "Masquer le mot de passe"
 },
 "hide phone number screenshot block": {
  "zh": "隐藏手机号 截屏 屏蔽",
  "fr": "masquer le numéro capture d'écran blocage"
 },
 "Hide votes": {
  "zh": "隐藏投票结果",
  "fr": "Masquer les votes"
 },
 "Hide votes from members": {
  "zh": "对成员隐藏投票结果",
  "fr": "Masquer les votes aux membres"
 },
 "Home internet provider": {
  "zh": "家庭宽带运营商",
  "fr": "Fournisseur d'internet domestique"
 },
 "Home recipes and restaurant reviews": {
  "zh": "家常食谱与餐厅点评",
  "fr": "Recettes maison et avis de restaurants"
 },
 "How are you? Is your stuff ready?": {
  "zh": "你好吗？东西准备好了吗？",
  "fr": "Ça va ? Tes affaires sont prêtes ?"
 },
 "how to change language": {
  "zh": "如何更改语言",
  "fr": "comment changer la langue"
 },
 "Huda": {
  "zh": "胡达",
  "fr": "Huda"
 },
 "I couldn't find anything matching “${query}”. Try simpler words, a person's name or a service (e.g. “electricity” or “Mariam's file”).": {
  "zh": "没有找到与“${query}”相关的内容。试试更简单的词、人名或服务名（例如“电费”或“玛丽亚姆的文件”）。",
  "fr": "Je n'ai rien trouvé pour « ${query} ». Essayez des mots plus simples, un nom de personne ou un service (ex. « électricité » ou « fichier de Mariam »)."
 },
 "I have a password": {
  "zh": "我有密码",
  "fr": "J'ai un mot de passe"
 },
 "I miss you": {
  "zh": "我想你了",
  "fr": "Tu me manques"
 },
 "I understand my wallet balance (${balance} EGP) will be lost": {
  "zh": "我明白我的钱包余额（${balance} 埃镑）将会丢失",
  "fr": "Je comprends que le solde de mon portefeuille (${balance} EGP) sera perdu"
 },
 "I uploaded the file to the group": {
  "zh": "我把文件上传到群里了",
  "fr": "J'ai mis le fichier dans le groupe"
 },
 "I uploaded the new brand version, tell me what you think": {
  "zh": "我上传了新版品牌设计，告诉我你们的想法",
  "fr": "J'ai mis en ligne la nouvelle version de l'identité, dites-moi ce que vous en pensez"
 },
 "Icon": {
  "zh": "图标",
  "fr": "Icône"
 },
 "If off, only \"New message\" is shown": {
  "zh": "关闭后仅显示“新消息”",
  "fr": "Si désactivé, seul « Nouveau message » s'affiche"
 },
 "If the preview doesn't show, download the file and open it on your device.": {
  "zh": "如果无法预览，请下载文件并在设备上打开。",
  "fr": "Si l'aperçu ne s'affiche pas, téléchargez le fichier et ouvrez-le sur votre appareil."
 },
 "In a channel you post; subscribers read and react only — and can't see each other.": {
  "zh": "在频道里由您发布，订阅者只能阅读和回应——而且彼此看不到。",
  "fr": "Dans une chaîne, c'est vous qui publiez ; les abonnés ne font que lire et réagir — et ne se voient pas entre eux."
 },
 "In maqam Hijaz, with a string instrument and drum": {
  "zh": "希贾兹调式，配弦乐器与鼓",
  "fr": "En maqam Hijaz, avec un instrument à cordes et un tambour"
 },
 "Inappropriate": {
  "zh": "内容不当",
  "fr": "Inapproprié"
 },
 "Incognito": {
  "zh": "匿名",
  "fr": "Incognito"
 },
 "Incoming": {
  "zh": "来电",
  "fr": "Entrant"
 },
 "Incoming call": {
  "zh": "来电",
  "fr": "Appel entrant"
 },
 "Incoming video call": {
  "zh": "视频来电",
  "fr": "Appel vidéo entrant"
 },
 "Incoming voice call": {
  "zh": "语音来电",
  "fr": "Appel vocal entrant"
 },
 "Incorrect code": {
  "zh": "验证码不正确",
  "fr": "Code incorrect"
 },
 "Incorrect code, please try again": {
  "zh": "验证码不正确，请重试",
  "fr": "Code incorrect, veuillez réessayer"
 },
 "Incorrect PIN": {
  "zh": "PIN 码错误",
  "fr": "Code PIN incorrect"
 },
 "Info": {
  "zh": "信息",
  "fr": "Informations"
 },
 "Insufficient balance": {
  "zh": "余额不足",
  "fr": "Solde insuffisant"
 },
 "Insurance": {
  "zh": "保险",
  "fr": "Assurance"
 },
 "Insurance premium": {
  "zh": "保险费",
  "fr": "Prime d'assurance"
 },
 "Insure your car in two minutes": {
  "zh": "两分钟为爱车投保",
  "fr": "Assurez votre voiture en deux minutes"
 },
 "Internet": {
  "zh": "网络",
  "fr": "Internet"
 },
 "Invalid code": {
  "zh": "无效的优惠码",
  "fr": "Code invalide"
 },
 "Invalid code or not for this service": {
  "zh": "优惠码无效或不适用于该服务",
  "fr": "Code invalide ou ne correspondant pas à ce service"
 },
 "Invite (${notOn.length})": {
  "zh": "邀请加入（${notOn.length}）",
  "fr": "Inviter (${notOn.length})"
 },
 "Join": {
  "zh": "加入",
  "fr": "Rejoindre"
 },
 "Join with my real identity": {
  "zh": "以真实身份加入",
  "fr": "Rejoindre avec ma vraie identité"
 },
 "Join with temporary identity": {
  "zh": "以临时身份加入",
  "fr": "Rejoindre avec une identité temporaire"
 },
 "Join with your real identity or a temporary one?": {
  "zh": "用真实身份还是临时身份加入？",
  "fr": "Rejoindre avec votre vraie identité ou une identité temporaire ?"
 },
 "Joined": {
  "zh": "已加入",
  "fr": "Membre"
 },
 "Joining with a temporary identity is available from age 18 — you can join with your real identity": {
  "zh": "使用临时身份加入需年满 18 岁——您可以用真实身份加入",
  "fr": "Rejoindre avec une identité temporaire est possible à partir de 18 ans — vous pouvez rejoindre avec votre identité réelle"
 },
 "Jump straight in with the demo account “Karim El-Shennawy” and its mock data. Or sign in with": {
  "zh": "直接使用演示账号“卡里姆·谢瑙伊”及其模拟数据进入。或使用号码",
  "fr": "Entrez directement avec le compte de démo « Karim El-Shennawy » et ses données fictives. Ou connectez-vous avec"
 },
 "Jump straight in with the demo account “Karim El-Shennawy” and its mock data. Or try the one-time code": {
  "zh": "直接使用演示账户「Karim El-Shennawy」及其示例数据进入，或试试一次性验证码登录",
  "fr": "Entrez directement avec le compte de démonstration « Karim El-Shennawy » et ses données fictives. Ou essayez le code à usage unique"
 },
 "Just now": {
  "zh": "刚刚",
  "fr": "À l'instant"
 },
 "Just your email — no password needed": {
  "zh": "只需邮箱——无需密码",
  "fr": "Votre e-mail seulement — sans mot de passe"
 },
 "Karim Adel": {
  "zh": "卡里姆·阿迪勒",
  "fr": "Karim Adel"
 },
 "Karim El-Shennawy": {
  "zh": "卡里姆·谢瑙伊",
  "fr": "Karim El-Shennawy"
 },
 "Koshari": {
  "zh": "科沙里饭",
  "fr": "Koshari"
 },
 "Landline": {
  "zh": "座机",
  "fr": "Ligne fixe"
 },
 "Landline number": {
  "zh": "座机号码",
  "fr": "Numéro de ligne fixe"
 },
 "Landline phone": {
  "zh": "座机电话",
  "fr": "Téléphone fixe"
 },
 "Language": {
  "zh": "语言",
  "fr": "Langue"
 },
 "Lapis": {
  "zh": "青金石",
  "fr": "Lapis-lazuli"
 },
 "Last active 3 days ago": {
  "zh": "3 天前最后活跃",
  "fr": "Dernière activité il y a 3 jours"
 },
 "Last active yesterday 9:40 PM": {
  "zh": "昨天 晚上 9:40 最后活跃",
  "fr": "Dernière activité hier à 21:40"
 },
 "Layla": {
  "zh": "蕾拉",
  "fr": "Layla"
 },
 "Learn more": {
  "zh": "了解更多",
  "fr": "En savoir plus"
 },
 "Learn to code from scratch 💻": {
  "zh": "从零开始学编程 💻",
  "fr": "Apprenez à coder de zéro 💻"
 },
 "Leave group": {
  "zh": "退出群组",
  "fr": "Quitter le groupe"
 },
 "Letter": {
  "zh": "字母",
  "fr": "Lettre"
 },
 "Light mode": {
  "zh": "浅色模式",
  "fr": "Mode clair"
 },
 "Limits until age ${FULL_CAPACITY_AGE}": {
  "zh": "${FULL_CAPACITY_AGE} 岁以下的限额",
  "fr": "Plafonds jusqu'à ${FULL_CAPACITY_AGE} ans"
 },
 "Line is busy": {
  "zh": "线路忙",
  "fr": "La ligne est occupée"
 },
 "Link the number": {
  "zh": "绑定号码",
  "fr": "Associer le numéro"
 },
 "Linked. You can sign in with this number, and the code goes to your email.": {
  "zh": "已绑定。您可以用该号码登录，验证码会发送到您的邮箱。",
  "fr": "Associé. Vous pouvez vous connecter avec ce numéro, et le code arrive par e-mail."
 },
 "listening": {
  "zh": "收听中",
  "fr": "à l'écoute"
 },
 "Listening": {
  "zh": "收听中",
  "fr": "À l'écoute"
 },
 "live": {
  "zh": "人在线",
  "fr": "en ligne"
 },
 "Live translation": {
  "zh": "实时翻译",
  "fr": "Traduction en direct"
 },
 "Live translation on real calls needs speech-to-text (not connected yet) — translation works in chat.": {
  "zh": "真实通话的实时翻译需要语音转文字功能（尚未接入）——文字聊天中的翻译可以使用。",
  "fr": "La traduction en direct des appels réels nécessite la reconnaissance vocale (pas encore connectée) — la traduction fonctionne dans les discussions."
 },
 "Loading…": {
  "zh": "正在加载…",
  "fr": "Chargement…"
 },
 "Log out": {
  "zh": "退出登录",
  "fr": "Se déconnecter"
 },
 "Mariam": {
  "zh": "玛丽亚姆",
  "fr": "Mariam"
 },
 "Mariam Abdallah": {
  "zh": "玛丽亚姆·阿卜杜拉",
  "fr": "Mariam Abdallah"
 },
 "Match analysis and predictions": {
  "zh": "比赛分析与预测",
  "fr": "Analyses et pronostics de matchs"
 },
 "Matching contacts…": {
  "zh": "正在匹配通讯录…",
  "fr": "Correspondance des contacts…"
 },
 "Matching relies on a phone number verified by SMS, and SMS verification isn't enabled yet — so it would return no results. Invite your friends with a link until verification is available.": {
  "zh": "匹配依赖经短信验证的手机号，而短信验证尚未启用——因此不会有任何结果。在验证可用之前，请用链接邀请好友。",
  "fr": "La correspondance repose sur un numéro vérifié par SMS, et la vérification par SMS n'est pas encore activée — elle ne donnerait donc aucun résultat. Invitez vos amis avec un lien en attendant."
 },
 "Max per transaction: ${limits.tx} EGP": {
  "zh": "单笔交易上限：${limits.tx} 埃镑",
  "fr": "Montant maximal par opération : ${limits.tx} EGP"
 },
 "Max wallet balance: ${limits.balance} EGP": {
  "zh": "钱包余额上限：${limits.balance} 埃镑",
  "fr": "Solde maximal du portefeuille : ${limits.balance} EGP"
 },
 "members": {
  "zh": "位成员",
  "fr": "membres"
 },
 "Members can see who voted": {
  "zh": "成员可以看到谁投了票",
  "fr": "Les membres voient qui a voté"
 },
 "Members can see who voted, by name": {
  "zh": "成员可以看到投票者的姓名",
  "fr": "Les membres voient le nom de ceux qui ont voté"
 },
 "Members see counts only, not names": {
  "zh": "成员只能看到票数，看不到姓名",
  "fr": "Les membres ne voient que les totaux, pas les noms"
 },
 "Merry Christmas": {
  "zh": "圣诞快乐",
  "fr": "Joyeux Noël"
 },
 "Message": {
  "zh": "消息",
  "fr": "Message"
 },
 "Message deleted": {
  "zh": "消息已删除",
  "fr": "Message supprimé"
 },
 "Message options": {
  "zh": "消息选项",
  "fr": "Options du message"
 },
 "Message several people": {
  "zh": "发送给多人",
  "fr": "Message à plusieurs personnes"
 },
 "Message tone": {
  "zh": "消息提示音",
  "fr": "Son des messages"
 },
 "Message wasn't sent": {
  "zh": "消息未发送",
  "fr": "Le message n'a pas été envoyé"
 },
 "Messages": {
  "zh": "消息",
  "fr": "Messages"
 },
 "messages from Youssef": {
  "zh": "优素福的消息",
  "fr": "messages de Youssef"
 },
 "Meter number": {
  "zh": "电表号",
  "fr": "Numéro de compteur"
 },
 "Mic": {
  "zh": "麦克风",
  "fr": "Micro"
 },
 "Microphone permission is needed": {
  "zh": "需要麦克风权限",
  "fr": "L'autorisation du micro est nécessaire"
 },
 "Microphone permission is needed to listen and talk": {
  "zh": "需要麦克风权限才能收听和发言",
  "fr": "L'autorisation du micro est nécessaire pour écouter et parler"
 },
 "Missed": {
  "zh": "未接",
  "fr": "Manqués"
 },
 "Mobile bill": {
  "zh": "手机账单",
  "fr": "Facture mobile"
 },
 "Mobile credit top-up": {
  "zh": "手机话费充值",
  "fr": "Recharge de crédit mobile"
 },
 "Mobile line bill": {
  "zh": "手机线路账单",
  "fr": "Facture de ligne mobile"
 },
 "Mobile number": {
  "zh": "手机号码",
  "fr": "Numéro de mobile"
 },
 "Mobile top-up": {
  "zh": "手机充值",
  "fr": "Recharge mobile"
 },
 "Monday morning": {
  "zh": "周一上午",
  "fr": "Lundi matin"
 },
 "More emoji": {
  "zh": "更多表情",
  "fr": "Plus d'émojis"
 },
 "Mother's Day": {
  "zh": "母亲节快乐",
  "fr": "Fête des mères"
 },
 "Multiple answers": {
  "zh": "可多选",
  "fr": "Plusieurs réponses"
 },
 "Muted": {
  "zh": "已静音",
  "fr": "Muet"
 },
 "My channels": {
  "zh": "我的频道",
  "fr": "Mes chaînes"
 },
 "My groups": {
  "zh": "我的群组",
  "fr": "Mes groupes"
 },
 "My language (I read and hear in)": {
  "zh": "我的语言（我用它阅读和收听）",
  "fr": "Ma langue (je lis et j'écoute dans cette langue)"
 },
 "Name": {
  "zh": "姓名",
  "fr": "Nom"
 },
 "name photo status profile avatar": {
  "zh": "姓名 头像 状态 个人资料",
  "fr": "nom photo statut profil avatar"
 },
 "Natural gas company": {
  "zh": "天然气公司",
  "fr": "Société de gaz naturel"
 },
 "Nature": {
  "zh": "自然与天气",
  "fr": "Nature et météo"
 },
 "New": {
  "zh": "新建",
  "fr": "Nouveau"
 },
 "New account with a password": {
  "zh": "创建带密码的新账户",
  "fr": "Nouveau compte avec mot de passe"
 },
 "New channel": {
  "zh": "新建频道",
  "fr": "Nouvelle chaîne"
 },
 "New job openings every day": {
  "zh": "每天都有新的招聘机会",
  "fr": "De nouvelles offres d'emploi chaque jour"
 },
 "New password": {
  "zh": "新密码",
  "fr": "Nouveau mot de passe"
 },
 "New password (at least ${MIN_PASS} characters)": {
  "zh": "新密码（至少 ${MIN_PASS} 个字符）",
  "fr": "Nouveau mot de passe (au moins ${MIN_PASS} caractères)"
 },
 "New password (at least ${MIN} characters)": {
  "zh": "新密码（至少 ${MIN} 个字符）",
  "fr": "Nouveau mot de passe (au moins ${MIN} caractères)"
 },
 "New poll": {
  "zh": "新建投票",
  "fr": "Nouveau sondage"
 },
 "New registrations are closed for now.": {
  "zh": "新用户注册暂时关闭。",
  "fr": "Les nouvelles inscriptions sont temporairement fermées."
 },
 "New room": {
  "zh": "新房间",
  "fr": "Nouveau salon"
 },
 "New story": {
  "zh": "新动态",
  "fr": "Nouvelle story"
 },
 "Next": {
  "zh": "下一个",
  "fr": "Suivant"
 },
 "Night Traveler": {
  "zh": "夜行者",
  "fr": "Voyageur de la nuit"
 },
 "Nile": {
  "zh": "尼罗蓝",
  "fr": "Bleu Nil"
 },
 "Nile Café": {
  "zh": "尼罗河咖啡馆",
  "fr": "Café du Nil"
 },
 "Nile night": {
  "zh": "尼罗之夜",
  "fr": "Nuit du Nil"
 },
 "Nile rose": {
  "zh": "尼罗玫瑰",
  "fr": "Rose du Nil"
 },
 "Nile Star": {
  "zh": "尼罗河之星",
  "fr": "Étoile du Nil"
 },
 "No answer": {
  "zh": "无人接听",
  "fr": "Pas de réponse"
 },
 "No blocked users.": {
  "zh": "没有已屏蔽的用户。",
  "fr": "Aucun utilisateur bloqué."
 },
 "No calls": {
  "zh": "没有通话记录",
  "fr": "Aucun appel"
 },
 "No channels yet — subscribe below or create yours": {
  "zh": "还没有频道——在下方订阅或创建您自己的频道",
  "fr": "Aucune chaîne pour l'instant — abonnez-vous ci-dessous ou créez la vôtre"
 },
 "No chat with that name": {
  "zh": "没有该名称的聊天",
  "fr": "Aucune discussion portant ce nom"
 },
 "No chats yet — start one with the button below": {
  "zh": "还没有聊天——点击下方按钮开始",
  "fr": "Aucune discussion — commencez-en une avec le bouton ci-dessous"
 },
 "No connection to the server": {
  "zh": "无法连接到服务器",
  "fr": "Pas de connexion au serveur"
 },
 "No groups yet — create one or join below": {
  "zh": "还没有群组——创建一个或在下方加入",
  "fr": "Aucun groupe pour l'instant — créez-en un ou rejoignez-en un ci-dessous"
 },
 "No messages yet": {
  "zh": "暂无消息",
  "fr": "Aucun message"
 },
 "No messages yet — start the conversation": {
  "zh": "暂无消息——开始对话吧",
  "fr": "Aucun message — lancez la conversation"
 },
 "No microphone found": {
  "zh": "设备上没有麦克风",
  "fr": "Aucun micro détecté"
 },
 "No offers right now": {
  "zh": "目前没有优惠",
  "fr": "Aucune offre pour le moment"
 },
 "No open rooms right now — create one with +": {
  "zh": "目前没有开放的房间——用 + 创建一个",
  "fr": "Aucun salon ouvert pour l'instant — créez-en un avec +"
 },
 "No other open sessions.": {
  "zh": "没有其他打开的会话。",
  "fr": "Aucune autre session ouverte."
 },
 "No results": {
  "zh": "无结果",
  "fr": "Aucun résultat"
 },
 "No starred messages yet": {
  "zh": "还没有星标消息",
  "fr": "Aucun message suivi pour l'instant"
 },
 "No text preview": {
  "zh": "无文本预览",
  "fr": "Aucun aperçu texte"
 },
 "No thanks, invite with a link": {
  "zh": "不用了，我用链接邀请",
  "fr": "Non merci, inviter avec un lien"
 },
 "No voice rooms right now": {
  "zh": "目前没有语音房间",
  "fr": "Aucun salon vocal pour le moment"
 },
 "No votes yet": {
  "zh": "还没有人投票",
  "fr": "Aucun vote pour l'instant"
 },
 "No, keep my account": {
  "zh": "不，保留我的账户",
  "fr": "Non, conserver mon compte"
 },
 "None": {
  "zh": "无",
  "fr": "Aucun"
 },
 "None of your contacts are on the app yet. Invite them below 👇": {
  "zh": "您的联系人还没有人使用该应用。在下方邀请他们 👇",
  "fr": "Aucun de vos contacts n'utilise encore l'application. Invitez-les ci-dessous 👇"
 },
 "Not connected to the server": {
  "zh": "未连接到服务器",
  "fr": "Non connecté au serveur"
 },
 "Not now": {
  "zh": "以后再说",
  "fr": "Pas maintenant"
 },
 "Not saved, try again": {
  "zh": "未保存，请重试",
  "fr": "Non enregistré, réessayez"
 },
 "Not sent, try again": {
  "zh": "未发送，请重试",
  "fr": "Non envoyé, réessayez"
 },
 "Nothing in this filter": {
  "zh": "该筛选下没有结果",
  "fr": "Aucun résultat pour ce filtre"
 },
 "Nothing matching from ${interp.person} yet.": {
  "zh": "暂时没有来自 ${interp.person} 的相关内容。",
  "fr": "Rien de correspondant de ${interp.person} pour le moment."
 },
 "Notification tone": {
  "zh": "通知提示音",
  "fr": "Son de notification"
 },
 "Notifications": {
  "zh": "通知",
  "fr": "Notifications"
 },
 "Notifications are blocked — enable them in site settings": {
  "zh": "浏览器已阻止通知——请在网站设置中开启",
  "fr": "Les notifications sont bloquées — activez-les dans les réglages du site"
 },
 "Nour": {
  "zh": "努尔",
  "fr": "Nour"
 },
 "Nour El-Hoda": {
  "zh": "努尔·胡达",
  "fr": "Nour El-Hoda"
 },
 "Now": {
  "zh": "现在",
  "fr": "Maintenant"
 },
 "Nubian": {
  "zh": "努比亚风",
  "fr": "Nubien"
 },
 "Objects": {
  "zh": "物品与符号",
  "fr": "Objets et symboles"
 },
 "offer": {
  "zh": "优惠",
  "fr": "offres"
 },
 "Offer": {
  "zh": "优惠",
  "fr": "Offre"
 },
 "Offers": {
  "zh": "优惠",
  "fr": "Offres"
 },
 "Offers & discounts": {
  "zh": "优惠与折扣",
  "fr": "Offres et réductions"
 },
 "Okay, don't forget to send the file too": {
  "zh": "好的，别忘了也把文件发过来",
  "fr": "D'accord, n'oublie pas d'envoyer aussi le fichier"
 },
 "Okay, I'll review it in a bit": {
  "zh": "好的，我稍后看看",
  "fr": "D'accord, je regarde ça dans un moment"
 },
 "On Raa Chat (${onApp.length})": {
  "zh": "已在 Raa Chat 上（${onApp.length}）",
  "fr": "Sur Raa Chat (${onApp.length})"
 },
 "One answer": {
  "zh": "单选",
  "fr": "Une seule réponse"
 },
 "Online": {
  "zh": "线上",
  "fr": "En ligne"
 },
 "Online it is. I'll send the link before the meeting": {
  "zh": "那就线上吧，我会在会议前把链接发出来",
  "fr": "Ce sera en ligne. J'enverrai le lien avant la réunion"
 },
 "Open Friends": {
  "zh": "打开好友页面",
  "fr": "Ouvrir la page Amis"
 },
 "Open the dashboard (direct sign-in)": {
  "zh": "打开控制面板（直接登录）",
  "fr": "Ouvrir le tableau de bord (connexion directe)"
 },
 "Open your email, copy the code, and paste it into the first box — it fills all six by itself. Nothing else after that.": {
  "zh": "打开邮箱复制验证码，粘贴到第一个输入框——它会自动填满六个格子。之后无需其他操作。",
  "fr": "Ouvrez votre e-mail, copiez le code et collez-le dans la première case — il remplit les six tout seul. Rien d'autre ensuite."
 },
 "Option ${i + 1}": {
  "zh": "选项 ${i + 1}",
  "fr": "Option ${i + 1}"
 },
 "Options": {
  "zh": "选项",
  "fr": "Options"
 },
 "Order now": {
  "zh": "立即下单",
  "fr": "Commander"
 },
 "Order your first drink and get the second free all week.": {
  "zh": "首杯下单，整周第二杯免费。",
  "fr": "Commandez votre première boisson et obtenez la deuxième gratuite toute la semaine."
 },
 "Outgoing": {
  "zh": "去电",
  "fr": "Sortant"
 },
 "Papyrus": {
  "zh": "纸莎草",
  "fr": "Papyrus"
 },
 "Party": {
  "zh": "庆祝",
  "fr": "Fête"
 },
 "Password": {
  "zh": "密码",
  "fr": "Mot de passe"
 },
 "Password (at least ${MIN_PASS} characters)": {
  "zh": "密码（至少 ${MIN_PASS} 个字符）",
  "fr": "Mot de passe (au moins ${MIN_PASS} caractères)"
 },
 "Pause": {
  "zh": "暂停",
  "fr": "Pause"
 },
 "Pay": {
  "zh": "支付",
  "fr": "Payer"
 },
 "Pay your bills": {
  "zh": "缴纳账单",
  "fr": "Payez vos factures"
 },
 "Pay your policy over 12 months with no interest.": {
  "zh": "保费分 12 个月支付，无利息。",
  "fr": "Payez votre police sur 12 mois sans intérêts."
 },
 "Payment records are kept without any identifying data, for accounting obligations.": {
  "zh": "出于会计义务，付款记录会在不含任何身份信息的情况下保留。",
  "fr": "Les enregistrements de paiement sont conservés sans donnée identifiante, pour les obligations comptables."
 },
 "Payment service": {
  "zh": "缴费服务",
  "fr": "Service de paiement"
 },
 "Payment successful": {
  "zh": "支付成功",
  "fr": "Paiement réussi"
 },
 "People": {
  "zh": "联系人",
  "fr": "Personnes"
 },
 "People in here now": {
  "zh": "现在有人在房间里",
  "fr": "Des personnes sont présentes"
 },
 "Pharaoh Store": {
  "zh": "法老商店",
  "fr": "Boutique Pharaon"
 },
 "Pharaonic": {
  "zh": "法老风",
  "fr": "Pharaonique"
 },
 "Pharaonic 🏺": {
  "zh": "法老 🏺",
  "fr": "Pharaonique 🏺"
 },
 "Pharaonic sounds": {
  "zh": "法老之声",
  "fr": "Sons pharaoniques"
 },
 "Pharaonic stickers": {
  "zh": "法老贴纸",
  "fr": "Stickers pharaoniques"
 },
 "Phone": {
  "zh": "手机",
  "fr": "Téléphone"
 },
 "Phone number": {
  "zh": "电话号码",
  "fr": "Numéro de téléphone"
 },
 "Phone number for sign-in": {
  "zh": "用于登录的手机号",
  "fr": "Numéro de téléphone pour la connexion"
 },
 "Photo": {
  "zh": "照片",
  "fr": "Photo"
 },
 "Pick a chat from the list to start, or open Services to pay bills.": {
  "zh": "从列表中选择聊天开始，或打开“服务”缴费。",
  "fr": "Choisissez une discussion dans la liste, ou ouvrez Services pour payer vos factures."
 },
 "Pick an emoji": {
  "zh": "选择表情",
  "fr": "Choisir un émoji"
 },
 "Pin": {
  "zh": "置顶",
  "fr": "Épingler"
 },
 "PIN temporarily locked, try again later": {
  "zh": "密码已暂时锁定，请稍后再试",
  "fr": "Code temporairement bloqué, réessayez plus tard"
 },
 "Pinned": {
  "zh": "已置顶",
  "fr": "Épinglée"
 },
 "Pinning failed — try again": {
  "zh": "置顶失败——请重试",
  "fr": "L'épinglage a échoué — réessayez"
 },
 "Plain": {
  "zh": "纯色",
  "fr": "Uni"
 },
 "Play ${r.labelEn}": {
  "zh": "播放 ${r.labelEn}",
  "fr": "Lire ${r.labelEn}"
 },
 "Play voice message": {
  "zh": "播放语音消息",
  "fr": "Lire le message vocal"
 },
 "Playback position": {
  "zh": "播放位置",
  "fr": "Position de lecture"
 },
 "Playback speed": {
  "zh": "播放速度",
  "fr": "Vitesse de lecture"
 },
 "Plum": {
  "zh": "紫色",
  "fr": "Prune"
 },
 "PM": {
  "zh": "下午",
  "fr": "PM"
 },
 "Policy number": {
  "zh": "保单号",
  "fr": "Numéro de police"
 },
 "Poll": {
  "zh": "投票",
  "fr": "Sondage"
 },
 "Poll not sent, try again": {
  "zh": "投票未发送，请重试",
  "fr": "Sondage non envoyé, réessayez"
 },
 "Polls and pinned chats are live 🎉": {
  "zh": "投票和置顶聊天已上线 🎉",
  "fr": "Les sondages et les discussions épinglées sont disponibles 🎉"
 },
 "Post": {
  "zh": "发布",
  "fr": "Publier"
 },
 "Prayer Times 🕌": {
  "zh": "礼拜时间 🕌",
  "fr": "Horaires de prière 🕌"
 },
 "Preparing…": {
  "zh": "正在准备…",
  "fr": "Préparation…"
 },
 "Previous": {
  "zh": "上一个",
  "fr": "Précédent"
 },
 "Privacy": {
  "zh": "隐私",
  "fr": "Confidentialité"
 },
 "Privacy & security": {
  "zh": "隐私与安全",
  "fr": "Confidentialité et sécurité"
 },
 "Privacy policy": {
  "zh": "隐私政策",
  "fr": "Politique de confidentialité"
 },
 "Privacy Policy": {
  "zh": "隐私政策",
  "fr": "Politique de confidentialité"
 },
 "Profile": {
  "zh": "个人资料",
  "fr": "Profil"
 },
 "Project Ideas 💡": {
  "zh": "项目点子 💡",
  "fr": "Idées de projets 💡"
 },
 "Public group": {
  "zh": "公开群组",
  "fr": "Groupe public"
 },
 "Put the text back": {
  "zh": "把文字放回输入框",
  "fr": "Remettre le texte dans le champ"
 },
 "Pyramid under stars": {
  "zh": "星空下的金字塔",
  "fr": "Pyramide sous les étoiles"
 },
 "Question": {
  "zh": "问题",
  "fr": "Question"
 },
 "Quiet grey": {
  "zh": "静谧灰",
  "fr": "Gris discret"
 },
 "Ra sunset": {
  "zh": "拉神落日",
  "fr": "Coucher de soleil de Rê"
 },
 "Raa Chat is for adults — 18 or older.": {
  "zh": "Raa Chat 仅面向成年人——18 岁及以上。",
  "fr": "Raa Chat est réservé aux adultes — 18 ans ou plus."
 },
 "Raa Chat is for adults (${ADULT_AGE}+) — we do not save a date of birth below that.": {
  "zh": "Raa Chat 仅面向成年人（${ADULT_AGE} 岁及以上）——我们不会保存低于该年龄的出生日期。",
  "fr": "Raa Chat est réservé aux adultes (${ADULT_AGE} ans et plus) — nous n'enregistrons pas de date de naissance inférieure."
 },
 "Raa Chat is for adults (${ADULT_AGE}+). Wallet and bill payment open only to those aged ${ADULT_AGE} or over, and stay closed until your date of birth is set. Your date of birth is your own declaration; we ask for no documents to prove it.": {
  "zh": "Raa Chat 仅面向成年人（${ADULT_AGE} 岁及以上）。钱包和账单支付仅对 ${ADULT_AGE} 岁及以上的用户开放，在未填写出生日期前保持关闭。出生日期由您自行声明，我们不要求提供任何证明文件。",
  "fr": "Raa Chat est réservé aux adultes (${ADULT_AGE} ans et plus). Le portefeuille et le paiement de factures ne s'ouvrent qu'aux personnes de ${ADULT_AGE} ans ou plus et restent fermés tant que votre date de naissance n'est pas renseignée. Votre date de naissance est une déclaration sur l'honneur ; nous ne demandons aucun justificatif."
 },
 "Raa Chat is for adults (${ADULT_AGE}+). Your date of birth is set, so wallet and bill payment are available to you.": {
  "zh": "Raa Chat 仅面向成年人（${ADULT_AGE} 岁及以上）。您的出生日期已填写，因此钱包和账单支付对您开放。",
  "fr": "Raa Chat est réservé aux adultes (${ADULT_AGE} ans et plus). Votre date de naissance est renseignée, le portefeuille et le paiement de factures vous sont donc accessibles."
 },
 "Raa Chat News 📣": {
  "zh": "Raa Chat 快讯 📣",
  "fr": "Actualités Raa Chat 📣"
 },
 "Raa Chat team": {
  "zh": "Raa Chat 团队",
  "fr": "L'équipe Raa Chat"
 },
 "Raa Chat Web": {
  "zh": "Raa Chat 网页版",
  "fr": "Raa Chat Web"
 },
 "Raa Chat Web · Mac": {
  "zh": "Raa Chat 网页版 · Mac",
  "fr": "Raa Chat Web · Mac"
 },
 "Ramadan Kareem": {
  "zh": "斋月吉庆",
  "fr": "Ramadan Karim"
 },
 "Reactions": {
  "zh": "回应",
  "fr": "Réactions"
 },
 "Read": {
  "zh": "已读",
  "fr": "Lu"
 },
 "Read translations aloud": {
  "zh": "朗读翻译",
  "fr": "Lire les traductions à voix haute"
 },
 "Reading contacts is available in the mobile app. From a browser you can invite friends with a link instead.": {
  "zh": "读取联系人仅在手机应用中可用。在浏览器中，您可以改用链接邀请好友。",
  "fr": "La lecture des contacts est disponible dans l'application mobile. Depuis un navigateur, invitez plutôt vos amis avec un lien."
 },
 "Ready to send": {
  "zh": "可以发送",
  "fr": "Prêt à envoyer"
 },
 "Recent searches": {
  "zh": "最近搜索",
  "fr": "Recherches récentes"
 },
 "Recent transactions": {
  "zh": "最近交易",
  "fr": "Transactions récentes"
 },
 "Recipes & Food 🍲": {
  "zh": "食谱与美食 🍲",
  "fr": "Recettes et cuisine 🍲"
 },
 "Recording isn't supported in this browser.": {
  "zh": "此浏览器不支持录制。",
  "fr": "L'enregistrement n'est pas pris en charge par ce navigateur."
 },
 "Related terms": {
  "zh": "相关词",
  "fr": "Termes associés"
 },
 "Remember me": {
  "zh": "记住我",
  "fr": "Se souvenir de moi"
 },
 "Remove": {
  "zh": "移除",
  "fr": "Retirer"
 },
 "Remove attachment": {
  "zh": "移除附件",
  "fr": "Retirer la pièce jointe"
 },
 "Remove number": {
  "zh": "移除号码",
  "fr": "Retirer le numéro"
 },
 "Remove option": {
  "zh": "删除该选项",
  "fr": "Supprimer l'option"
 },
 "Remove photo": {
  "zh": "移除照片",
  "fr": "Retirer la photo"
 },
 "Removed. Signing in with that number is no longer available.": {
  "zh": "已移除。无法再使用该号码登录。",
  "fr": "Retiré. La connexion avec ce numéro n'est plus possible."
 },
 "Repeat it": {
  "zh": "再输入一次",
  "fr": "Saisissez-le à nouveau"
 },
 "Reply": {
  "zh": "回复",
  "fr": "Répondre"
 },
 "Reply with voice": {
  "zh": "语音回复",
  "fr": "Répondre par la voix"
 },
 "Replying to": {
  "zh": "回复给",
  "fr": "En réponse à"
 },
 "Report": {
  "zh": "举报",
  "fr": "Signaler"
 },
 "Report reason:": {
  "zh": "举报原因：",
  "fr": "Motif du signalement :"
 },
 "Reported": {
  "zh": "已举报",
  "fr": "Signalé"
 },
 "Reported, thank you": {
  "zh": "已举报，谢谢",
  "fr": "Signalé, merci"
 },
 "Resend code": {
  "zh": "重新发送验证码",
  "fr": "Renvoyer le code"
 },
 "Resend in ${seconds}s": {
  "zh": "${seconds} 秒后可重新发送",
  "fr": "Renvoyer dans ${seconds} s"
 },
 "Reset today": {
  "zh": "重置今天",
  "fr": "Réinitialiser aujourd'hui"
 },
 "Retake": {
  "zh": "重拍",
  "fr": "Reprendre"
 },
 "room": {
  "zh": "房间",
  "fr": "salons"
 },
 "Room name, e.g. Design chat 🎨": {
  "zh": "房间名称，例如：设计聊天 🎨",
  "fr": "Nom du salon, ex. Discussion design 🎨"
 },
 "Rooms": {
  "zh": "房间",
  "fr": "Salons"
 },
 "Rooms & services": {
  "zh": "房间与服务",
  "fr": "Salons et services"
 },
 "Rotate": {
  "zh": "旋转",
  "fr": "Pivoter"
 },
 "Saidi": {
  "zh": "上埃及风",
  "fr": "Saïdi"
 },
 "Sara": {
  "zh": "萨拉",
  "fr": "Sara"
 },
 "Sara Mounir": {
  "zh": "萨拉·穆尼尔",
  "fr": "Sara Mounir"
 },
 "Save": {
  "zh": "保存",
  "fr": "Enregistrer"
 },
 "Save changes": {
  "zh": "保存更改",
  "fr": "Enregistrer les modifications"
 },
 "Saved ✓": {
  "zh": "已保存 ✓",
  "fr": "Enregistré ✓"
 },
 "Scam": {
  "zh": "诈骗",
  "fr": "Arnaque"
 },
 "screenshots are blocked automatically": {
  "zh": "已自动禁止截屏",
  "fr": "les captures d'écran sont bloquées automatiquement"
 },
 "Search": {
  "zh": "搜索",
  "fr": "Recherche"
 },
 "Search chats": {
  "zh": "搜索聊天",
  "fr": "Rechercher une discussion"
 },
 "Search chats, people and services": {
  "zh": "搜索聊天、联系人和服务",
  "fr": "Rechercher discussions, personnes et services"
 },
 "Search contacts": {
  "zh": "搜索联系人",
  "fr": "Rechercher des contacts"
 },
 "Searching chats & contacts": {
  "zh": "正在搜索聊天和联系人",
  "fr": "Recherche dans les discussions et contacts"
 },
 "Searching services & settings": {
  "zh": "正在搜索服务和设置",
  "fr": "Recherche dans les services et réglages"
 },
 "Security": {
  "zh": "安全",
  "fr": "Sécurité"
 },
 "See votes": {
  "zh": "谁投了票",
  "fr": "Qui a voté"
 },
 "See which of your contacts are on Raa Chat": {
  "zh": "看看哪些联系人已在 Raa Chat 上",
  "fr": "Voyez quels contacts sont sur Raa Chat"
 },
 "See who's on Raa Chat": {
  "zh": "看看谁已在 Raa Chat 上",
  "fr": "Voyez qui est sur Raa Chat"
 },
 "Select all": {
  "zh": "全选",
  "fr": "Tout sélectionner"
 },
 "Select ringtone ${r.labelEn}": {
  "zh": "选择铃声 ${r.labelEn}",
  "fr": "Choisir la sonnerie ${r.labelEn}"
 },
 "selected": {
  "zh": "已选择",
  "fr": "sélectionnés"
 },
 "Selected: ${sel.length}": {
  "zh": "已选择：${sel.length}",
  "fr": "Sélectionnés : ${sel.length}"
 },
 "Send": {
  "zh": "发送",
  "fr": "Envoyer"
 },
 "Send me a confirmation code": {
  "zh": "给我发送确认码",
  "fr": "Envoyez-moi un code de confirmation"
 },
 "Send me the code": {
  "zh": "给我发送验证码",
  "fr": "Envoyez-moi le code"
 },
 "Send me the confirmation code": {
  "zh": "给我发送确认码",
  "fr": "Envoyez-moi le code de confirmation"
 },
 "Send poll": {
  "zh": "发送投票",
  "fr": "Envoyer le sondage"
 },
 "Send the confirmation code to my email": {
  "zh": "将确认码发送到我的邮箱",
  "fr": "Envoyer le code de confirmation à mon e-mail"
 },
 "Send voice message": {
  "zh": "发送语音消息",
  "fr": "Envoyer le message vocal"
 },
 "Sender blocked": {
  "zh": "已屏蔽发送者",
  "fr": "Expéditeur bloqué"
 },
 "Sending…": {
  "zh": "正在发送…",
  "fr": "Envoi…"
 },
 "Sent": {
  "zh": "已发送",
  "fr": "Envoyé"
 },
 "Sent ✓": {
  "zh": "已发送 ✓",
  "fr": "Envoyé ✓"
 },
 "Sent to ${done.ok} chats": {
  "zh": "已发送到 ${done.ok} 个聊天",
  "fr": "Envoyé à ${done.ok} discussions"
 },
 "service": {
  "zh": "服务",
  "fr": "services"
 },
 "Service": {
  "zh": "服务",
  "fr": "Service"
 },
 "Service not found": {
  "zh": "未找到服务",
  "fr": "Service introuvable"
 },
 "Services": {
  "zh": "服务",
  "fr": "Services"
 },
 "Services & offers": {
  "zh": "服务与优惠",
  "fr": "Services et offres"
 },
 "Set a password": {
  "zh": "为账户创建密码",
  "fr": "Créer un mot de passe"
 },
 "Set El-Habayeb Restaurant": {
  "zh": "哈巴耶卜夫人餐厅",
  "fr": "Restaurant Set El-Habayeb"
 },
 "Set password": {
  "zh": "创建密码",
  "fr": "Définir le mot de passe"
 },
 "Set the new password": {
  "zh": "设置新密码",
  "fr": "Définir le nouveau mot de passe"
 },
 "setting": {
  "zh": "设置",
  "fr": "paramètres"
 },
 "Settings": {
  "zh": "设置",
  "fr": "Paramètres"
 },
 "Sham El-Nessim": {
  "zh": "闻风节",
  "fr": "Cham el-Nessim"
 },
 "Share invite link": {
  "zh": "分享邀请链接",
  "fr": "Partager le lien d'invitation"
 },
 "Shop": {
  "zh": "选购",
  "fr": "Acheter"
 },
 "Short description (optional)": {
  "zh": "简短描述（可选）",
  "fr": "Courte description (facultatif)"
 },
 "Show message text in notifications": {
  "zh": "在通知中显示消息内容",
  "fr": "Afficher le texte des messages dans les notifications"
 },
 "Show next ad now": {
  "zh": "立即显示下一条广告",
  "fr": "Afficher la prochaine pub maintenant"
 },
 "Show password": {
  "zh": "显示密码",
  "fr": "Afficher le mot de passe"
 },
 "Shown": {
  "zh": "已展示",
  "fr": "Affichées"
 },
 "Sifr Academy": {
  "zh": "零学院",
  "fr": "Académie Sifr"
 },
 "Sign in": {
  "zh": "登录",
  "fr": "Connexion"
 },
 "Sign in or create an account": {
  "zh": "登录或创建账户",
  "fr": "Se connecter ou créer un compte"
 },
 "Sign in with a password": {
  "zh": "使用密码登录",
  "fr": "Se connecter avec un mot de passe"
 },
 "Sign in with an emailed code": {
  "zh": "使用邮箱验证码登录",
  "fr": "Se connecter avec un code reçu par e-mail"
 },
 "Sign in with your phone number or email": {
  "zh": "使用手机号或邮箱登录",
  "fr": "Connectez-vous avec votre numéro de téléphone ou e-mail"
 },
 "Sign up": {
  "zh": "报名",
  "fr": "S'inscrire"
 },
 "Signing in with a phone number is temporarily unavailable — please use email.": {
  "zh": "手机号登录暂时不可用——请使用电子邮件。",
  "fr": "La connexion par numéro de téléphone est temporairement indisponible — utilisez l'e-mail."
 },
 "Size": {
  "zh": "大小",
  "fr": "Taille"
 },
 "Something went wrong, try again": {
  "zh": "出错了，请重试",
  "fr": "Une erreur s'est produite, réessayez"
 },
 "Something went wrong, try again.": {
  "zh": "出错了，请重试。",
  "fr": "Une erreur s'est produite, réessayez."
 },
 "Soon": {
  "zh": "敬请期待",
  "fr": "Bientôt"
 },
 "sound tone hijaz nile temple sistrum bell": {
  "zh": "提示音 音色 希贾兹 尼罗 神庙 叉铃 铃声",
  "fr": "son tonalité hijaz nil temple sistre cloche"
 },
 "Sounds good 👍": {
  "zh": "好的 👍",
  "fr": "Ça marche 👍"
 },
 "Sounds good, I'll send it along with it": {
  "zh": "没问题，我会一起发给你",
  "fr": "Entendu, je l'enverrai avec"
 },
 "Spam": {
  "zh": "垃圾信息",
  "fr": "Spam"
 },
 "Speaker": {
  "zh": "扬声器",
  "fr": "Haut-parleur"
 },
 "Speaking": {
  "zh": "发言中",
  "fr": "En train de parler"
 },
 "Star": {
  "zh": "标记星标",
  "fr": "Marquer d'une étoile"
 },
 "Starred": {
  "zh": "已加星标",
  "fr": "Suivi d'une étoile"
 },
 "Starred messages": {
  "zh": "星标消息",
  "fr": "Messages suivis"
 },
 "Start recording": {
  "zh": "开始录制",
  "fr": "Démarrer l'enregistrement"
 },
 "Status": {
  "zh": "状态",
  "fr": "Statut"
 },
 "Stop": {
  "zh": "停止",
  "fr": "Arrêter"
 },
 "Stop ${r.labelEn}": {
  "zh": "停止 ${r.labelEn}",
  "fr": "Arrêter ${r.labelEn}"
 },
 "Stories": {
  "zh": "动态",
  "fr": "Stories"
 },
 "Story": {
  "zh": "动态",
  "fr": "Story"
 },
 "Subscribe": {
  "zh": "订阅",
  "fr": "S'abonner"
 },
 "subscribers": {
  "zh": "订阅者",
  "fr": "abonnés"
 },
 "Subscription number": {
  "zh": "订阅号",
  "fr": "Numéro d'abonnement"
 },
 "Sun temple": {
  "zh": "太阳神庙",
  "fr": "Temple du Soleil"
 },
 "Sunday afternoon": {
  "zh": "周日下午",
  "fr": "Dimanche après-midi"
 },
 "Sunday morning": {
  "zh": "周日上午",
  "fr": "Dimanche matin"
 },
 "Tap any message and choose “Star” to find it quickly here.": {
  "zh": "长按任意消息并选择「标记星标」，即可在这里快速找到它。",
  "fr": "Appuyez sur un message et choisissez « Marquer d'une étoile » pour le retrouver rapidement ici."
 },
 "Tap to join": {
  "zh": "点击加入",
  "fr": "Appuyez pour rejoindre"
 },
 "Tarek": {
  "zh": "塔里克",
  "fr": "Tarek"
 },
 "Tech News 📱": {
  "zh": "科技资讯 📱",
  "fr": "Actualités tech 📱"
 },
 "Temple corridor": {
  "zh": "神庙长廊",
  "fr": "Couloir du temple"
 },
 "Terms": {
  "zh": "条款",
  "fr": "Conditions"
 },
 "Test notification": {
  "zh": "测试通知",
  "fr": "Notification de test"
 },
 "text": {
  "zh": "文字",
  "fr": "texte"
 },
 "Text messages are not end-to-end encrypted, so do not share highly sensitive data in them. The connection between the app and the server is encrypted (TLS).": {
  "zh": "文字消息未进行端到端加密，因此请勿在其中分享高度敏感的数据。应用与服务器之间的连接是加密的（TLS）。",
  "fr": "Les messages texte ne sont pas chiffrés de bout en bout ; n'y partagez donc pas de données très sensibles. La connexion entre l'application et le serveur est chiffrée (TLS)."
 },
 "Text size": {
  "zh": "字体大小",
  "fr": "Taille du texte"
 },
 "Thank you": {
  "zh": "谢谢",
  "fr": "Merci"
 },
 "That code is wrong or expired — ask for a new one.": {
  "zh": "验证码错误或已过期——请重新获取。",
  "fr": "Ce code est incorrect ou expiré — demandez-en un nouveau."
 },
 "That date of birth isn't valid": {
  "zh": "出生日期无效",
  "fr": "Date de naissance non valide"
 },
 "That date of birth isn't valid.": {
  "zh": "出生日期无效。",
  "fr": "Cette date de naissance n'est pas valide."
 },
 "That email doesn't look right.": {
  "zh": "电子邮件地址格式不正确。",
  "fr": "Cette adresse e-mail semble incorrecte."
 },
 "That method isn't available right now — please use email.": {
  "zh": "该方式目前不可用——请使用电子邮件。",
  "fr": "Cette méthode n'est pas disponible pour le moment — utilisez l'e-mail."
 },
 "That name breaks the Raa Chat community rules.": {
  "zh": "该名称违反了 Raa Chat 的社区规范。",
  "fr": "Ce nom enfreint les règles de la communauté Raa Chat."
 },
 "That setting lives in: ${set.doc.title}.": {
  "zh": "该设置位于：${set.doc.title}。",
  "fr": "Ce réglage se trouve dans : ${set.doc.title}."
 },
 "The bill is finally paid 🎉": {
  "zh": "账单终于付清了 🎉",
  "fr": "La facture est enfin payée 🎉"
 },
 "The browser refused to copy": {
  "zh": "浏览器拒绝了复制操作",
  "fr": "Le navigateur a refusé la copie"
 },
 "The call has ended": {
  "zh": "通话已结束",
  "fr": "L'appel est terminé"
 },
 "The code goes to the email linked to this number — not an SMS. If the number isn't linked to an account, no code will arrive.": {
  "zh": "验证码会发送到与该号码绑定的邮箱——不是短信。如果该号码未绑定账户，则不会收到验证码。",
  "fr": "Le code est envoyé à l'e-mail associé à ce numéro — pas par SMS. Si le numéro n'est lié à aucun compte, aucun code n'arrivera."
 },
 "The connection dropped before the server replied — it may have arrived. Check the chat before sending again.": {
  "zh": "服务器回复前连接中断——消息可能已送达。请先查看聊天记录再重新发送。",
  "fr": "La connexion a été interrompue avant la réponse du serveur — le message est peut-être arrivé. Vérifiez la discussion avant de le renvoyer."
 },
 "The demo searches its local data. The backend will connect a real language model and semantic search.": {
  "zh": "演示版搜索本地数据。后端将接入真正的语言模型和语义搜索。",
  "fr": "La démo cherche dans ses données locales. Le backend connectera un vrai modèle de langage et une recherche sémantique."
 },
 "The demo translates about ${PHRASES.length} common phrases between Arabic, English, Chinese and French. The backend will connect a real translation engine for any sentence and any language. Try typing:": {
  "zh": "演示版可在阿拉伯语、英语、中文和法语之间翻译约 ${PHRASES.length} 个常用短语。后端将接入真正的翻译引擎，支持任意句子和任意语言。试试输入：",
  "fr": "La démo traduit environ ${PHRASES.length} phrases courantes entre l'arabe, l'anglais, le chinois et le français. Le backend connectera un vrai moteur de traduction pour n'importe quelle phrase et langue. Essayez de taper :"
 },
 "The demo translates about 43 common phrases between Arabic, English, Chinese and French. The backend will connect a real translation engine for any sentence and any language. Try typing:": {
  "zh": "演示版可在阿拉伯语、英语、中文和法语之间翻译约 43 个常用短语。后端将接入真正的翻译引擎，支持任意句子和任意语言。试试输入：",
  "fr": "La démo traduit environ 43 phrases courantes entre l'arabe, l'anglais, le chinois et le français. Le backend connectera un vrai moteur de traduction pour n'importe quelle phrase et langue. Essayez de taper :"
 },
 "the file Mariam sent": {
  "zh": "玛丽亚姆发的文件",
  "fr": "le fichier envoyé par Mariam"
 },
 "The microphone isn't available in this preview, so this is a silent demo recording. In a regular browser it records your real voice.": {
  "zh": "此预览中无法使用麦克风，因此这是静音演示录音。在普通浏览器中会录制你的真实声音。",
  "fr": "Le micro n'est pas disponible dans cet aperçu : il s'agit d'un enregistrement de démo silencieux. Dans un navigateur normal, votre vraie voix est enregistrée."
 },
 "The number is for signing in only — it won't make your contacts find you, because we can't verify it's yours without an SMS.": {
  "zh": "该号码仅用于登录——它不会让联系人找到您，因为没有短信我们无法验证它属于您。",
  "fr": "Le numéro sert uniquement à la connexion — il ne permettra pas à vos contacts de vous trouver, car nous ne pouvons pas vérifier qu'il vous appartient sans SMS."
 },
 "The rest of Raa Chat is open to you: messages, groups, voice rooms, calls and stories.": {
  "zh": "Raa Chat 的其余功能对您开放：消息、群组、语音房间、通话和动态。",
  "fr": "Le reste de Raa Chat vous est ouvert : messages, groupes, salons vocaux, appels et stories."
 },
 "The server has notifications turned off": {
  "zh": "服务器未开启通知",
  "fr": "Le serveur n'a pas activé les notifications"
 },
 "The two don't match": {
  "zh": "两次输入不一致",
  "fr": "Les deux ne correspondent pas"
 },
 "The voice room is full (8 people)": {
  "zh": "语音房间已满（8 人）",
  "fr": "Le salon vocal est complet (8 personnes)"
 },
 "The wallet and bill payment are available from age ${ADULT_AGE}. Add your date of birth in your profile to unlock them.": {
  "zh": "钱包和账单支付面向 ${ADULT_AGE} 岁及以上用户。请在个人资料中填写出生日期以解锁。",
  "fr": "Le portefeuille et le paiement de factures sont accessibles à partir de ${ADULT_AGE} ans. Indiquez votre date de naissance dans votre profil pour les débloquer."
 },
 "The wallet and bill payment involve financial transactions, so they're available from age ${ADULT_AGE}.": {
  "zh": "钱包和账单支付涉及金融交易，因此面向 ${ADULT_AGE} 岁及以上用户。",
  "fr": "Le portefeuille et le paiement de factures impliquent des opérations financières ; ils sont donc accessibles à partir de ${ADULT_AGE} ans."
 },
 "Their language (my words are translated to)": {
  "zh": "对方的语言（我的话会翻译成这种语言）",
  "fr": "Sa langue (mes mots sont traduits dans cette langue)"
 },
 "There is no limit on the number of group members": {
  "zh": "群成员数量没有上限",
  "fr": "Il n'y a aucune limite au nombre de membres du groupe"
 },
 "There's no account with this email.": {
  "zh": "没有使用此电子邮件的账户。",
  "fr": "Aucun compte n'est associé à cette adresse e-mail."
 },
 "These are the devices signed in to your account. If you see one you don't recognize, end its session right away.": {
  "zh": "这些是已登录你账号的设备。如果看到不认识的设备，请立即结束其会话。",
  "fr": "Voici les appareils connectés à votre compte. Si vous en voyez un que vous ne reconnaissez pas, terminez sa session immédiatement."
 },
 "They're offline right now": {
  "zh": "对方当前不在线",
  "fr": "Votre correspondant est hors ligne"
 },
 "This account has no email. Add one from Account so codes can reach you.": {
  "zh": "该账户没有电子邮件。请在「账户」中添加，以便接收验证码。",
  "fr": "Ce compte n'a pas d'e-mail. Ajoutez-en un depuis Compte pour recevoir les codes."
 },
 "This account is suspended. To ask about it: info@datalifeai.com": {
  "zh": "该账户已被暂停。如需咨询：info@datalifeai.com",
  "fr": "Ce compte est suspendu. Pour toute question : info@datalifeai.com"
 },
 "This channel is read-only — you can still react": {
  "zh": "该频道仅供阅读——您仍可以用表情回应",
  "fr": "Cette chaîne est en lecture seule — vous pouvez quand même réagir"
 },
 "This code doesn't apply to this service": {
  "zh": "此优惠码不适用于该服务",
  "fr": "Ce code ne s'applique pas à ce service"
 },
 "This device · Mobile": {
  "zh": "本设备 · 手机",
  "fr": "Cet appareil · Mobile"
 },
 "This device or browser can't read contacts. Use the mobile app, or invite friends with the link.": {
  "zh": "此设备或浏览器无法读取通讯录。请使用手机应用，或用链接邀请好友。",
  "fr": "Cet appareil ou ce navigateur ne peut pas lire les contacts. Utilisez l'application mobile ou invitez vos amis avec le lien."
 },
 "This email has an account that signs in with a code. Sign in with the code, then set a password from Account → Security.": {
  "zh": "该电子邮件的账户使用验证码登录。请先用验证码登录，然后在「账户 → 安全」中设置密码。",
  "fr": "Ce compte se connecte avec un code. Connectez-vous avec le code, puis définissez un mot de passe dans Compte → Sécurité."
 },
 "This email is already registered — sign in with your password.": {
  "zh": "该电子邮件已注册——请使用密码登录。",
  "fr": "Cette adresse e-mail est déjà inscrite — connectez-vous avec votre mot de passe."
 },
 "This is above the limit allowed for your age": {
  "zh": "该金额超过了您年龄允许的上限",
  "fr": "Ce montant dépasse la limite autorisée pour votre âge"
 },
 "This is how a Raa Chat رع شات notification looks": {
  "zh": "这是 Raa Chat 通知的样子",
  "fr": "Voici à quoi ressemble une notification Raa Chat"
 },
 "This is how your text will look 🙂": {
  "zh": "您的文字会这样显示 🙂",
  "fr": "Voici à quoi ressemblera votre texte 🙂"
 },
 "This is the only thing nobody else has access to, so you own the domain": {
  "zh": "这是唯一没有别人能访问的东西，所以域名归你所有",
  "fr": "C'est la seule chose à laquelle personne d'autre n'a accès, c'est donc vous qui possédez le domaine"
 },
 "This is your first sign-in with this email, so we need your date of birth. Your code is still valid.": {
  "zh": "这是您第一次使用该电子邮件登录，因此需要您的出生日期。您的验证码仍然有效。",
  "fr": "C'est votre première connexion avec cet e-mail, nous avons donc besoin de votre date de naissance. Votre code est encore valide."
 },
 "This message was deleted": {
  "zh": "此消息已被删除",
  "fr": "Ce message a été supprimé"
 },
 "Today": {
  "zh": "今天",
  "fr": "Aujourd'hui"
 },
 "Tonight's Football Talk ⚽": {
  "zh": "今晚足球聊天 ⚽",
  "fr": "Discussion foot de ce soir ⚽"
 },
 "Too many attempts — wait a minute and try again.": {
  "zh": "尝试次数过多——请稍候一分钟后再试。",
  "fr": "Trop de tentatives — attendez une minute et réessayez."
 },
 "Top up": {
  "zh": "充值",
  "fr": "Recharge"
 },
 "Top-up & payments · coming soon": {
  "zh": "充值与支付 · 敬请期待",
  "fr": "Recharge et paiements · bientôt disponible"
 },
 "Top-up amount": {
  "zh": "充值金额",
  "fr": "Montant de la recharge"
 },
 "Total": {
  "zh": "合计",
  "fr": "Total"
 },
 "Transaction no.": {
  "zh": "交易编号",
  "fr": "N° de transaction"
 },
 "Translate": {
  "zh": "翻译",
  "fr": "Traduire"
 },
 "Translate messages live": {
  "zh": "实时翻译消息",
  "fr": "Traduire les messages en direct"
 },
 "Translate the call live": {
  "zh": "实时翻译通话",
  "fr": "Traduire l'appel en direct"
 },
 "Try again": {
  "zh": "重试",
  "fr": "Réessayer"
 },
 "Try asking": {
  "zh": "试着问问",
  "fr": "Essayez de demander"
 },
 "Try deep search": {
  "zh": "试试深度搜索",
  "fr": "Essayer la recherche approfondie"
 },
 "Try Raa Chat! Chat, calls and voice rooms: ${url}": {
  "zh": "来试试 Raa Chat！聊天、通话和语音房间：${url}",
  "fr": "Essayez Raa Chat ! Messages, appels et salons vocaux : ${url}"
 },
 "Try Raa Chat! Chat, calls and voice rooms.": {
  "zh": "来试试 Raa Chat！聊天、通话和语音房间。",
  "fr": "Essayez Raa Chat ! Messages, appels et salons vocaux."
 },
 "Turn on": {
  "zh": "开启",
  "fr": "Activer"
 },
 "Turn on notifications": {
  "zh": "开启通知",
  "fr": "Activer les notifications"
 },
 "Type": {
  "zh": "类型",
  "fr": "Type"
 },
 "Type a message…": {
  "zh": "输入消息…",
  "fr": "Écrivez un message…"
 },
 "Unblock": {
  "zh": "取消屏蔽",
  "fr": "Débloquer"
 },
 "Understanding the question": {
  "zh": "正在理解问题",
  "fr": "Compréhension de la question"
 },
 "Understands your question and synonyms, searches everything and summarizes": {
  "zh": "理解你的问题和同义词，搜索全部内容并总结",
  "fr": "Comprend votre question et les synonymes, cherche partout et résume"
 },
 "Unpin": {
  "zh": "取消置顶",
  "fr": "Désépingler"
 },
 "Unread": {
  "zh": "未读",
  "fr": "Non lus"
 },
 "Unread messages": {
  "zh": "未读消息",
  "fr": "Messages non lus"
 },
 "Unstar": {
  "zh": "取消星标",
  "fr": "Retirer l'étoile"
 },
 "Unsubscribe": {
  "zh": "取消订阅",
  "fr": "Se désabonner"
 },
 "Up to 1 min": {
  "zh": "最长 1 分钟",
  "fr": "Jusqu'à 1 min"
 },
 "Up to 15 EGP": {
  "zh": "最高 15 埃镑",
  "fr": "Jusqu'à 15 EGP"
 },
 "Up to 30 EGP": {
  "zh": "最高 30 埃镑",
  "fr": "Jusqu'à 30 EGP"
 },
 "Up to 50 EGP": {
  "zh": "最高 50 埃镑",
  "fr": "Jusqu'à 50 EGP"
 },
 "Upcoming": {
  "zh": "即将展示",
  "fr": "À venir"
 },
 "Use": {
  "zh": "使用",
  "fr": "Utiliser"
 },
 "User": {
  "zh": "用户",
  "fr": "Utilisateur"
 },
 "vibrate ringtone messages": {
  "zh": "振动 铃声 消息",
  "fr": "vibration sonnerie messages"
 },
 "Vibrates for messages, notifications and calls, with a different pattern per ringtone": {
  "zh": "消息、通知和来电时振动，每种铃声的振动方式不同",
  "fr": "Vibre pour les messages, notifications et appels, avec un motif différent par sonnerie"
 },
 "Vibration": {
  "zh": "振动",
  "fr": "Vibration"
 },
 "Video": {
  "zh": "视频",
  "fr": "Vidéo"
 },
 "Video & filters": {
  "zh": "视频与滤镜",
  "fr": "Vidéo et filtres"
 },
 "Video call": {
  "zh": "视频通话",
  "fr": "Appel vidéo"
 },
 "Video is over 10 MB, record a shorter clip.": {
  "zh": "视频超过 10 MB，请录制更短的片段。",
  "fr": "La vidéo dépasse 10 Mo, enregistrez une séquence plus courte."
 },
 "Voice and video calls, however, are end-to-end encrypted and never pass through our servers.": {
  "zh": "而语音和视频通话则是端到端加密的，绝不经过我们的服务器。",
  "fr": "Les appels audio et vidéo, en revanche, sont chiffrés de bout en bout et ne transitent jamais par nos serveurs."
 },
 "Voice call": {
  "zh": "语音通话",
  "fr": "Appel vocal"
 },
 "Voice message": {
  "zh": "语音消息",
  "fr": "Message vocal"
 },
 "voice room": {
  "zh": "语音房间",
  "fr": "salon vocal"
 },
 "Voice room": {
  "zh": "语音房间",
  "fr": "Salon vocal"
 },
 "voice rooms": {
  "zh": "语音房间",
  "fr": "salons vocaux"
 },
 "Voice rooms": {
  "zh": "语音房间",
  "fr": "Salons vocaux"
 },
 "Voice rooms you follow": {
  "zh": "你关注的语音房间",
  "fr": "Salons vocaux que vous suivez"
 },
 "Vote not saved, try again": {
  "zh": "投票未保存，请重试",
  "fr": "Vote non enregistré, réessayez"
 },
 "Votes hidden from members": {
  "zh": "投票结果对成员隐藏",
  "fr": "Votes masqués aux membres"
 },
 "Waha Trips": {
  "zh": "绿洲旅行",
  "fr": "Voyages Waha"
 },
 "Waiting for speech…": {
  "zh": "等待说话…",
  "fr": "En attente de parole…"
 },
 "Wallet": {
  "zh": "钱包",
  "fr": "Portefeuille"
 },
 "Wallet & billing activity": {
  "zh": "钱包与账单动态",
  "fr": "Activité du portefeuille et des factures"
 },
 "Wallet balance": {
  "zh": "钱包余额",
  "fr": "Solde du portefeuille"
 },
 "Wallet top-up": {
  "zh": "钱包充值",
  "fr": "Recharge du portefeuille"
 },
 "Water": {
  "zh": "水费",
  "fr": "Eau"
 },
 "We match the numbers saved on your phone against registered users so you can see who has the app and invite the rest. Numbers are not stored on our servers, and you can turn this off any time.": {
  "zh": "我们会将您手机中保存的号码与已注册用户进行匹配，让您看到谁已安装应用，并邀请其他人。号码不会存储在我们的服务器上，您可以随时关闭此功能。",
  "fr": "Nous comparons les numéros enregistrés sur votre téléphone aux utilisateurs inscrits afin de vous montrer qui a l'application et d'inviter les autres. Les numéros ne sont pas conservés sur nos serveurs et vous pouvez désactiver cette option à tout moment."
 },
 "We read the names and numbers on your phone and match them against registered users to show who has the app. Numbers are sent once for matching and are not stored on our servers. You can stop this any time.": {
  "zh": "我们会读取您手机中的姓名和号码，并与已注册用户匹配，以显示谁已安装应用、谁还没有。号码仅发送一次用于匹配，不会存储在我们的服务器上，您可以随时停止。",
  "fr": "Nous lisons les noms et numéros enregistrés sur votre téléphone et les comparons aux utilisateurs inscrits pour vous montrer qui a l'application. Les numéros sont envoyés une seule fois pour la correspondance et ne sont pas conservés sur nos serveurs. Vous pouvez arrêter à tout moment."
 },
 "We sent a confirmation code to": {
  "zh": "我们已将确认码发送至",
  "fr": "Nous avons envoyé un code de confirmation à"
 },
 "We'll email you a code to set a new password": {
  "zh": "我们会给您的邮箱发送一个用于设置新密码的验证码",
  "fr": "Nous vous enverrons par e-mail un code pour définir un nouveau mot de passe"
 },
 "Weekend deals on phones and headphones with free shipping.": {
  "zh": "周末手机和耳机优惠，免运费。",
  "fr": "Offres du week-end sur téléphones et casques, livraison gratuite."
 },
 "Weekend getaway 🌴": {
  "zh": "周末度假 🌴",
  "fr": "Escapade du week-end 🌴"
 },
 "Welcome to the channel 👋": {
  "zh": "欢迎来到本频道 👋",
  "fr": "Bienvenue sur la chaîne 👋"
 },
 "What food should we order?": {
  "zh": "我们点什么吃的？",
  "fr": "Qu'est-ce qu'on commande à manger ?"
 },
 "When should we hold the team meeting?": {
  "zh": "团队会议定在什么时候？",
  "fr": "Quand organisons-nous la réunion d'équipe ?"
 },
 "Work Group 💼": {
  "zh": "工作群 💼",
  "fr": "Groupe de travail 💼"
 },
 "Working late until dawn 💻": {
  "zh": "工作到天亮 💻",
  "fr": "Je travaille jusqu'à l'aube 💻"
 },
 "Write your message...": {
  "zh": "输入您的消息…",
  "fr": "Écrivez votre message…"
 },
 "Write your status…": {
  "zh": "写下你的状态…",
  "fr": "Écrivez votre statut…"
 },
 "Write your story text here…": {
  "zh": "在这里写下你的动态文字…",
  "fr": "Écrivez le texte de votre story ici…"
 },
 "Wrong email or password. If you never set a password, sign in with a code sent to your email.": {
  "zh": "电子邮件或密码错误。如果您从未设置过密码，请使用发送到邮箱的验证码登录。",
  "fr": "E-mail ou mot de passe incorrect. Si vous n'avez jamais défini de mot de passe, connectez-vous avec un code envoyé par e-mail."
 },
 "Yes, almost done, I'll send it to you now": {
  "zh": "是的，快好了，马上发给你",
  "fr": "Oui, presque fini, je te l'envoie tout de suite"
 },
 "Yesterday": {
  "zh": "昨天",
  "fr": "Hier"
 },
 "You": {
  "zh": "我",
  "fr": "Vous"
 },
 "You are": {
  "zh": "你是",
  "fr": "Vous êtes"
 },
 "You can close in": {
  "zh": "可在以下时间后关闭",
  "fr": "Vous pouvez fermer dans"
 },
 "You can pay “${svc.doc.title}” straight from your wallet (${svc.doc.body}).": {
  "zh": "你可以直接用钱包支付“${svc.doc.title}”（${svc.doc.body}）。",
  "fr": "Vous pouvez payer « ${svc.doc.title} » directement depuis votre portefeuille (${svc.doc.body})."
 },
 "You can pin up to ${MAX_PINNED} chats": {
  "zh": "最多可置顶 ${MAX_PINNED} 个聊天",
  "fr": "Vous pouvez épingler jusqu'à ${MAX_PINNED} discussions"
 },
 "You can sign in with this number or your email — the code goes to your email either way.": {
  "zh": "您可以用该号码或邮箱登录——两种方式验证码都发送到邮箱。",
  "fr": "Vous pouvez vous connecter avec ce numéro ou votre e-mail — dans les deux cas, le code arrive par e-mail."
 },
 "You get alerts even when the app is closed. On iPhone: add the app to your Home Screen first": {
  "zh": "即使应用关闭您也会收到提醒。在 iPhone 上：请先把应用添加到主屏幕",
  "fr": "Vous recevez des alertes même application fermée. Sur iPhone : ajoutez d'abord l'application à l'écran d'accueil"
 },
 "You leave all groups, and rooms you host are closed.": {
  "zh": "您将退出所有群组，您主持的房间将被关闭。",
  "fr": "Vous quittez tous les groupes et les salons que vous animez sont fermés."
 },
 "You own this channel": {
  "zh": "您是该频道的所有者",
  "fr": "Vous êtes propriétaire de cette chaîne"
 },
 "you post here": {
  "zh": "由您发布",
  "fr": "vous y publiez"
 },
 "You're in this room": {
  "zh": "您已在该房间中",
  "fr": "Vous êtes dans ce salon"
 },
 "You're subscribed to every available channel": {
  "zh": "您已订阅所有可用频道",
  "fr": "Vous êtes abonné à toutes les chaînes disponibles"
 },
 "Your account currently signs in with a one-time code every time. Set a password and use it from now on.": {
  "zh": "您的账户目前每次都使用一次性验证码登录。创建密码后即可改用密码登录。",
  "fr": "Votre compte se connecte actuellement avec un code à usage unique à chaque fois. Créez un mot de passe et utilisez-le désormais."
 },
 "Your account has no email, and the code is sent by email.": {
  "zh": "您的账户没有电子邮件，而验证码通过邮件发送。",
  "fr": "Votre compte n'a pas d'adresse e-mail, et le code est envoyé par e-mail."
 },
 "Your device or browser doesn't support vibration (works on Android)": {
  "zh": "你的设备或浏览器不支持振动（Android 上可用）",
  "fr": "Votre appareil ou navigateur ne prend pas en charge la vibration (fonctionne sur Android)"
 },
 "Your messages are removed from all chats; your stories and call history are erased.": {
  "zh": "您的消息将从所有聊天中移除，动态和通话记录将被清除。",
  "fr": "Vos messages sont retirés de toutes les discussions ; vos stories et votre historique d'appels sont effacés."
 },
 "Your morning coffee is on us ☕": {
  "zh": "你的早晨咖啡我们请客 ☕",
  "fr": "Votre café du matin est offert ☕"
 },
 "Your name as you'd like it shown": {
  "zh": "您希望显示的姓名",
  "fr": "Votre nom tel que vous souhaitez l'afficher"
 },
 "Your name as you'd like people to see it": {
  "zh": "您希望别人看到的姓名",
  "fr": "Votre nom tel que vous souhaitez que les autres le voient"
 },
 "Your name, email and a password — plus a one-time confirmation code": {
  "zh": "您的姓名、邮箱和密码——以及一次性确认码",
  "fr": "Votre nom, votre e-mail et un mot de passe — plus un code de confirmation à usage unique"
 },
 "Your name, photo and phone/email are erased and can't be restored.": {
  "zh": "您的姓名、头像、手机号和邮箱将被清除且无法恢复。",
  "fr": "Votre nom, votre photo, votre numéro et votre e-mail sont effacés et ne peuvent pas être restaurés."
 },
 "Your phone number is not shown to any other user": {
  "zh": "您的手机号不会显示给任何其他用户",
  "fr": "Votre numéro n'est montré à aucun autre utilisateur"
 },
 "Your profile photo": {
  "zh": "你的头像",
  "fr": "Votre photo de profil"
 },
 "Your story": {
  "zh": "我的动态",
  "fr": "Votre story"
 },
 "Your wallet · Kings' Treasure": {
  "zh": "你的钱包 · 国王宝库",
  "fr": "Votre portefeuille · Trésor des rois"
 },
 "Youssef": {
  "zh": "优素福",
  "fr": "Youssef"
 },
 "Youssef Kamel": {
  "zh": "优素福·卡迈勒",
  "fr": "Youssef Kamel"
 },
 "Ziad": {
  "zh": "齐亚德",
  "fr": "Ziad"
 },
 "Zoom": {
  "zh": "缩放",
  "fr": "Zoom"
 }
};
