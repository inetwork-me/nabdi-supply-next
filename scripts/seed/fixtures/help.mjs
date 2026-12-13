// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Help centre: topics, articles, support tickets and contact details (placeholders, DATA_MODEL §3.17).
import { t, HT, DT, TODAY, YESTERDAY, phone } from '../lib.mjs'

// frame: Help 161:14475 · Article 161:16155 · Ticket 161:20380
export const helpTopics = [
  { id: 'topic-start', title: t('Getting started', 'البداية'), icon: 'rocket' },
  { id: 'topic-buying', title: t('Buying and RFQs', 'الشراء وطلبات التسعير'), icon: 'shopping-cart' },
  { id: 'topic-receiving', title: t('Receiving and returns', 'الاستلام والمرتجعات'), icon: 'box-tick' },
  { id: 'topic-selling', title: t('Selling and listings', 'البيع والعروض'), icon: 'shop' },
  { id: 'topic-stock', title: t('Stock and the smart assistant', 'المخزون والمساعد الذكي'), icon: 'magic-star' },
  { id: 'topic-invoices', title: t('Invoices and payments', 'الفواتير والمدفوعات'), icon: 'receipt' },
]

/** [topicId, EN title, AR title, EN body, AR body, flags] */
const A = [
  ['topic-start', 'Setting up your company profile', 'تجهيز ملف منشأتك', 'Add your CR, VAT number and national address in Settings › Company. They print on every invoice.', 'أضف السجل التجاري والرقم الضريبي والعنوان الوطني من الإعدادات › المنشأة، وتطلع في كل فاتورة.'],
  ['topic-start', 'Adding a user', 'إضافة مستخدم', 'Go to Settings › Users, tap Invite, pick the role and branch, and we send the invite by SMS and email.', 'من الإعدادات › المستخدمين اضغط «دعوة»، اختر الدور والفرع، ونرسل الدعوة برسالة وإيميل.', { popular: true }],
  ['topic-start', 'Roles and permissions', 'الأدوار والصلاحيات', 'Each role opens only its modules. Purchasing officers can approve POs up to their limit.', 'كل دور يفتح وحداته بس. مسؤول المشتريات يعتمد أوامر الشراء لحد الحد المسموح له.'],
  ['topic-start', 'Working with several branches', 'الشغل مع أكثر من فرع', 'Switch branch from the top bar. Stock, orders and listings follow the branch you pick.', 'غيّر الفرع من الشريط العلوي، والمخزون والطلبات والعروض تمشي على الفرع اللي اخترته.'],
  ['topic-start', 'Turning modules on or off per branch', 'تشغيل الوحدات أو إيقافها لكل فرع', 'In Settings › Branches you can switch a module off for one branch. Open orders keep working.', 'من الإعدادات › الفروع تقدر توقف وحدة لفرع واحد، والطلبات المفتوحة تكمل عادي.'],
  ['topic-start', 'Hijri and Gregorian dates', 'التاريخ الهجري والميلادي', 'Dates show Hijri first with the Gregorian date under it. You can change this in Settings › Company.', 'التواريخ تطلع بالهجري أول وتحتها الميلادي، وتقدر تغيّرها من الإعدادات › المنشأة.'],

  ['topic-buying', 'Sending a request for quotation', 'إرسال طلب تسعير', 'Add the products and quantities, pick the whole market or selected providers, and set the closing date.', 'أضف المنتجات والكميات، اختر السوق كامل أو مزوّدين محددين، وحدد تاريخ الإغلاق.'],
  ['topic-buying', 'Comparing offers side by side', 'مقارنة العروض جنب بعض', 'Compare shows every offer by unit price, expiry, delivery and payment terms. The assistant marks its pick.', 'صفحة المقارنة تعرض كل عرض بسعر الحبة والانتهاء والتوصيل وشروط الدفع، والمساعد يعلّم على اختياره.'],
  ['topic-buying', 'Awarding an RFQ', 'ترسية طلب التسعير', 'Award the offer you want and we create the purchase order. You can tell the other providers in one tap.', 'رسّي العرض اللي يناسبك ونسوي لك أمر الشراء، وتقدر تبلّغ باقي المزوّدين بضغطة.'],
  ['topic-buying', 'Buying from the marketplace', 'الشراء من السوق', 'Add offers to the cart from several providers; checkout makes one purchase order per provider.', 'أضف عروض من أكثر من مزوّد للسلة، وعند الدفع يطلع أمر شراء لكل مزوّد.'],
  ['topic-buying', 'Approval limits for purchase orders', 'حدود اعتماد أوامر الشراء', 'Orders under the auto-approve limit go straight to the provider. Bigger ones need a second approval.', 'الطلبات اللي تحت حد الاعتماد التلقائي تروح للمزوّد على طول، والأكبر تحتاج اعتماد ثاني.'],
  ['topic-buying', 'Tracking a purchase order', 'متابعة أمر الشراء', 'The order page shows each step from approval to delivery, with the shipment number once it ships.', 'صفحة الطلب توريك كل خطوة من الاعتماد لين التوصيل، ورقم الشحنة أول ما تنشحن.'],
  ['topic-buying', 'Near-expiry deals', 'عروض قرب الانتهاء', 'Deals are discounted batches close to expiry. Check the expiry date fits how fast you use the product.', 'العروض هذي تشغيلات مخفّضة قريبة الانتهاء، تأكد إن تاريخها يناسب سرعة استهلاكك.'],
  ['topic-buying', 'Paying on 30-day terms', 'الدفع بالآجل 30 يوم', 'Trusted buyers can pay 30 days after delivery, up to the credit limit shown at checkout.', 'المشترين الموثوقين يقدرون يدفعون بعد 30 يوم من التوصيل، لحد الرصيد اللي يطلع عند الدفع.'],
  ['topic-buying', 'Rating a provider', 'تقييم المزوّد', 'After each delivery rate on-time, batch quality, prices and response. Ratings help other buyers too.', 'بعد كل توصيل قيّم الالتزام بالوقت وجودة التشغيلة والأسعار وسرعة الرد، وتقييمك يفيد غيرك.'],

  ['topic-receiving', 'How do I receive a shipment and match it to the PO?', 'كيف أستلم شحنة وأطابقها مع أمر الشراء؟',
    'Open Receiving, pick the order marked **Arrived**, and count each line. Enter the batch number and expiry from the box, mark damaged items, then confirm. Lines that differ from the PO are flagged so you can raise a return.',
    'افتح الاستلام، اختر الطلب اللي عليه **وصل**، وعدّ كل سطر. اكتب رقم التشغيلة وتاريخ الانتهاء من الكرتون، وعلّم على التالف، وبعدها أكّد. الأسطر اللي تختلف عن أمر الشراء تتعلّم عشان تفتح مرتجع.', { popular: true, top: true }],
  ['topic-receiving', 'Receiving a shipment', 'استلام شحنة', 'Each received line becomes a batch in the branch you pick, with its own expiry and cost.', 'كل سطر تستلمه يصير تشغيلة في الفرع اللي تختاره، بتاريخ انتهائه وتكلفته.', { popular: true }],
  ['topic-receiving', 'Recording damaged items', 'تسجيل الأصناف التالفة', 'Mark the damaged quantity on the line and add a photo or a note. It is not added to stock.', 'علّم الكمية التالفة على السطر وأضف صورة أو ملاحظة، وما تنضاف للمخزون.'],
  ['topic-receiving', 'Returning items to a provider', 'إرجاع أصناف للمزوّد', 'Start a return from the receipt, choose credit or replacement, and follow the provider’s answer.', 'ابدأ المرتجع من سند الاستلام، اختر رصيد أو تبديل، وتابع رد المزوّد.'],
  ['topic-receiving', 'Short shipments', 'الشحنات الناقصة', 'If fewer items arrive, receive what came. The rest stays open on the PO or you close it short.', 'إذا وصلك أقل، استلم اللي وصل، والباقي يظل مفتوح على أمر الشراء أو تقفله ناقص.'],
  ['topic-receiving', 'Matching the provider invoice', 'مطابقة فاتورة المزوّد', 'The provider invoice is checked against the PO and what you received before you pay it.', 'فاتورة المزوّد تنطابق مع أمر الشراء واللي استلمته قبل ما تدفعها.'],
  ['topic-receiving', 'Receiving into another branch', 'الاستلام في فرع ثاني', 'Change the branch on the receive form if the shipment arrived at a different branch.', 'غيّر الفرع في نموذج الاستلام إذا الشحنة وصلت فرع ثاني.'],

  ['topic-selling', 'Listing stock on the market', 'عرض المخزون في السوق', 'Pick the batch, the quantity and the price. Buyers see the expiry and your delivery time.', 'اختر التشغيلة والكمية والسعر، والمشترين يشوفون تاريخ الانتهاء ومدة توصيلك.'],
  ['topic-selling', 'Setting a fair price', 'تحديد سعر مناسب', 'We show the market median and your lowest allowed price (cost plus your minimum margin).', 'نوريك متوسط السوق وأقل سعر مسموح لك (التكلفة مع أقل هامش ربح).'],
  ['topic-selling', 'Pausing or ending a listing', 'إيقاف العرض أو إنهاؤه', 'Pause a listing any time. It also pauses itself if stock falls below your safety stock.', 'تقدر توقف العرض متى ما بغيت، ويوقف لحاله إذا نزل المخزون تحت مخزون الأمان.'],
  ['topic-selling', 'Accepting a sales order', 'قبول طلب بيع', 'Reply to new orders within 4 hours. Accepting reserves the batches so nobody else gets them.', 'رد على الطلبات الجديدة خلال 4 ساعات، والقبول يحجز التشغيلات عشان ما تروح لغيرك.'],
  ['topic-selling', 'Declining an order', 'رفض طلب', 'Pick a reason so the buyer knows, for example not enough quantity.', 'اختر السبب عشان يعرف المشتري، مثلاً الكمية ما تكفي.'],
  ['topic-selling', 'Shipping with your own driver', 'الشحن مع سائقك', 'Add the driver, the number of cartons and the time window. The buyer gets the tracking link.', 'أضف السائق وعدد الكراتين ووقت الوصول، والمشتري يوصله رابط التتبع.'],
  ['topic-selling', 'Near-expiry deals from your stock', 'عروض قرب الانتهاء من مخزونك', 'Discount batches close to expiry so they sell before they expire. The assistant suggests the discount.', 'خفّض التشغيلات القريبة من الانتهاء عشان تنباع قبل، والمساعد يقترح نسبة الخصم.'],
  ['topic-selling', 'Answering incoming RFQs', 'الرد على طلبات التسعير الواردة', 'We show which lines you can cover from stock. Send prices, batches and delivery in one offer.', 'نوريك الأسطر اللي تقدر تغطيها من مخزونك، وترسل الأسعار والتشغيلات والتوصيل في عرض واحد.'],

  ['topic-stock', 'Adding a batch', 'إضافة تشغيلة', 'Add the batch number, expiry, quantity and unit cost. Selling follows the earliest expiry first.', 'أضف رقم التشغيلة وتاريخ الانتهاء والكمية وتكلفة الحبة، والبيع يمشي على الأقرب انتهاءً أول.', { popular: true }],
  ['topic-stock', 'How do I add a new batch with its expiry date?', 'كيف أضيف تشغيلة جديدة بتاريخ انتهائها؟', 'Open Stock › Batches › Add batch. Pick the product and branch, type the batch number and expiry (Hijri or Gregorian), then the quantity and unit cost.', 'افتح المخزون › التشغيلات › إضافة تشغيلة. اختر المنتج والفرع، واكتب رقم التشغيلة وتاريخ الانتهاء (هجري أو ميلادي)، وبعدها الكمية وتكلفة الحبة.', { top: true }],
  ['topic-stock', 'Why does the assistant suggest less than market demand?', 'ليش المساعد يقترح أقل من طلب السوق؟', 'The assistant lists only your surplus: stock minus what you need for your target cover days and safety stock. Market demand only caps it.', 'المساعد يعرض الفائض بس: المخزون ناقص اللي تحتاجه لأيام التغطية ومخزون الأمان. طلب السوق بس يحدّ الكمية.', { top: true }],
  ['topic-stock', 'How the assistant works out the suggested quantity', 'كيف يحسب المساعد الكمية المقترحة',
    'Take syringes 5 ml: you have **900** boxes and need **740** for 30 days plus safety stock, so the surplus is 900 − 740 = **160**. The market asked for 400, so all 160 can be listed, rounded to full cartons.',
    'خذ مثلاً سرنجات 5 مل: عندك **900** علبة وتحتاج **740** لثلاثين يوم مع مخزون الأمان، فالفائض 900 − 740 = **160**. السوق طلب 400، فتقدر تعرض الـ160 كلها، مقرّبة لكراتين كاملة.'],
  ['topic-stock', 'Batches and FEFO', 'التشغيلات ونظام الأقرب انتهاءً', 'Orders take stock from the batch that expires first, then the one received first.', 'الطلبات تسحب من التشغيلة اللي تنتهي أول، وبعدها اللي انستلمت أول.'],
  ['topic-stock', 'Writing off expired stock', 'إتلاف المخزون المنتهي', 'Expired batches can’t be sold. Write them off with a reason; the loss shows in Reports.', 'التشغيلات المنتهية ما تنباع، أتلفها مع السبب، والخسارة تطلع في التقارير.'],
  ['topic-stock', 'Transfers between branches', 'التحويل بين الفروع', 'Move a batch or part of it to another branch. Both branches see the movement.', 'انقل تشغيلة أو جزء منها لفرع ثاني، والفرعين يشوفون الحركة.'],
  ['topic-stock', 'Monthly stock count', 'الجرد الشهري', 'Count each batch and save the difference as an adjustment with a reason.', 'اجرد كل تشغيلة واحفظ الفرق كتعديل مع السبب.'],
  ['topic-stock', 'Reorder points', 'حد إعادة الطلب', 'The reorder point covers your lead time plus safety stock. Below it, the assistant suggests a reorder.', 'حد إعادة الطلب يغطي مدة التوريد ومخزون الأمان، وإذا نزلت تحته المساعد يقترح تعيد الطلب.'],
  ['topic-stock', 'Assistant thresholds', 'إعدادات المساعد', 'Set target cover days, lead time, safety stock, the near-expiry window and your minimum margin.', 'حدد أيام التغطية ومدة التوريد ومخزون الأمان وفترة قرب الانتهاء وأقل هامش ربح.'],
  ['topic-stock', 'Accepting, editing or dismissing a suggestion', 'قبول الاقتراح أو تعديله أو تجاهله', 'Accept as is, edit the quantity or price, or dismiss with a reason. Everything is kept in History.', 'اقبله مثل ما هو، أو عدّل الكمية أو السعر، أو تجاهله مع السبب، وكل شي ينحفظ في السجل.'],

  ['topic-invoices', 'When do I get paid for an order I sold?', 'متى توصلني فلوس الطلب اللي بعته؟', 'Bank transfers arrive when the buyer pays. Card payments settle in 2 working days. On 30-day terms the buyer pays by the due date on the invoice.', 'التحويل البنكي يوصل أول ما يدفع المشتري، ومدفوعات البطاقة تنزل خلال يومين عمل. وبالآجل 30 يوم يدفع المشتري قبل تاريخ الاستحقاق اللي في الفاتورة.', { top: true }],
  ['topic-invoices', 'Overdue invoice', 'فاتورة متأخرة', 'Send a reminder by WhatsApp or email from the invoice page. We mark late payers on their profile.', 'أرسل تذكير بالواتساب أو الإيميل من صفحة الفاتورة، ونعلّم على المتأخرين في ملفهم.', { popular: true }],
  ['topic-invoices', 'E-invoices and the QR code', 'الفاتورة الإلكترونية ورمز QR', 'Every sales invoice is reported electronically and carries a QR code.', 'كل فاتورة بيع تنرفع إلكترونياً وفيها رمز QR.'],
  ['topic-invoices', 'Recording a payment', 'تسجيل دفعة', 'Record the amount, method and reference. The invoice closes when it is paid in full.', 'سجّل المبلغ وطريقة الدفع والمرجع، والفاتورة تتقفل إذا انسددت كاملة.'],
  ['topic-invoices', 'Paying a provider invoice', 'دفع فاتورة مزوّد', 'Pay by bank transfer or the company card from the invoice. The status shows the transfer in progress.', 'ادفع بتحويل بنكي أو بطاقة المنشأة من الفاتورة، والحالة توريك إن التحويل قيد التنفيذ.'],
  ['topic-invoices', 'Sending an invoice to the buyer', 'إرسال الفاتورة للمشتري', 'Send by WhatsApp, email or SMS, or print it. We show when it was opened.', 'أرسلها بالواتساب أو الإيميل أو رسالة نصية، أو اطبعها، ونوريك متى انفتحت.'],
  ['topic-invoices', 'Credit notes for returns', 'إشعارات الدائن للمرتجعات', 'An accepted return creates a credit note that lowers what you owe the provider.', 'المرتجع المقبول يطلع له إشعار دائن ينقّص المبلغ اللي عليك للمزوّد.'],
  ['topic-invoices', 'Changing the IBAN', 'تغيير الآيبان', 'Update the IBAN in Settings › Payment. For your safety we confirm the change by SMS.', 'حدّث الآيبان من الإعدادات › الدفع، وعشان أمانك نأكد التغيير برسالة.'],
]

export const articles = A.map(([topicId, en, ar, bodyEn, bodyAr, flags = {}], i) => ({
  id: `art-${String(i + 1).padStart(3, '0')}`, topicId, title: t(en, ar), body: t(bodyEn, bodyAr), popular: !!flags.popular, top: !!flags.top,
}))

// frame: Help 161:14475 (tickets) · Ticket 161:20380
export const tickets = [
  {
    id: 'TCK-0142', subject: t('Short shipment from Al Waha', 'شحنة ناقصة من الواحة'), topicId: 'topic-receiving', orderRef: { type: 'purchaseOrder', id: 'PO-1448-116' },
    status: 'in-progress', createdAt: HT(24, 6, '12:00'), lastReplyAt: DT(TODAY, '08:40'), channel: { whatsapp: phone(5, 7721), email: 'purchasing@alrayhan-pharma.example' },
  },
  {
    id: 'TCK-0137', subject: t('Changing the IBAN', 'تغيير الآيبان'), topicId: 'topic-invoices', orderRef: null,
    status: 'resolved', createdAt: HT(20, 6, '10:00'), lastReplyAt: DT(YESTERDAY, '13:00'), closedAt: DT(YESTERDAY, '13:00'), channel: { whatsapp: phone(5, 7721), email: 'purchasing@alrayhan-pharma.example' },
  },
]

/** Nabdi Supply support contact (placeholders). */
export const helpContact = {
  whatsapp: phone(3, 210), repliesWithinMin: 10, phone: '920 000 000', email: 'support@nabdi-supply.example',
  hours: t('Sunday to Thursday, 8 AM to 10 PM', 'من الأحد للخميس، من 8 الصبح لين 10 الليل'),
}
