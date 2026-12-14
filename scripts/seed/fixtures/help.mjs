// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Help centre: topics, articles, support tickets and contact details (placeholders, DATA_MODEL §3.17).
import { t, H, HT, DT, TODAY, YESTERDAY, phone } from '../lib.mjs'

// frame: Help 161:14475 · Article 161:16155 · Ticket 161:20380
// Titles, descriptions and icons follow Figma (decision 67).
export const helpTopics = [
  { id: 'topic-start', title: t('Getting started', 'البداية مع نبضي سبلاي'), description: t('Set up your account, branches and users.', 'أنشئ حسابك وأضف فروعك ومستخدميك.'), icon: 'info-circle' },
  { id: 'topic-buying', title: t('Buying and RFQs', 'الشراء وطلبات التسعير'), description: t('Request prices, compare and issue POs.', 'اطلب أسعار، قارن، وأصدر أوامر شراء.'), icon: 'shopping-cart' },
  { id: 'topic-receiving', title: t('Receiving and returns', 'الاستلام والمرتجعات'), description: t('Match shipments and log shortages.', 'طابق الشحنات وسجّل النقص والتلف.'), icon: 'truck-fast' },
  { id: 'topic-selling', title: t('Selling and listings', 'البيع والعروض'), description: t('List your surplus and take sales orders.', 'اعرض فائضك واستقبل طلبات البيع.'), icon: 'shop' },
  { id: 'topic-stock', title: t('Stock and the smart assistant', 'المخزون والمساعد الذكي'), description: t('Batches, days of cover and how the assistant works.', 'التشغيلات، أيام التغطية، وكيف يحسب المساعد.'), icon: 'magic-star' },
  { id: 'topic-invoices', title: t('Invoices and payments', 'الفواتير والمدفوعات'), description: t('VAT, collection and payment terms.', 'الضريبة، التحصيل، والدفع الآجل.'), icon: 'receipt-2' },
]

/** [topicId, EN title, AR title, EN body, AR body, flags] */
const A = [
  ['topic-start', 'Setting up your company profile', 'تجهيز ملف منشأتك', 'Add your CR, VAT number and national address in Settings › Company. They print on every invoice.', 'أضف السجل التجاري والرقم الضريبي والعنوان الوطني من الإعدادات › المنشأة، وتطلع في كل فاتورة.'],
  ['topic-start', 'Adding a user', 'إضافة مستخدم', 'Go to Settings › Users, tap Invite, pick the role and branch, and we send the invite by SMS and email.', 'من الإعدادات › المستخدمين اضغط «دعوة»، اختر الدور والفرع، ونرسل الدعوة برسالة وإيميل.', { popular: 4 }],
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
    'افتح الاستلام، اختر الطلب اللي عليه **وصل**، وعدّ كل سطر. اكتب رقم التشغيلة وتاريخ الانتهاء من الكرتون، وعلّم على التالف، وبعدها أكّد. الأسطر اللي تختلف عن أمر الشراء تتعلّم عشان تفتح مرتجع.',
    { popular: true, top: 1, lead: t('Open Receiving & returns, pick the shipment and scan each item or type the quantity. Log any shortage or damage before you approve, and the provider gets a credit note.', 'افتح «الاستلام والمرتجعات»، اختر الشحنة، وامسح باركود كل صنف أو اكتب الكمية. لو فيه نقص أو تلف سجّله قبل ما تعتمد الاستلام، ويطلع للمزوّد إشعار دائن.'), readMinutes: 3 }],
  ['topic-receiving', 'Receiving a shipment', 'استلام شحنة', 'Each received line becomes a batch in the branch you pick, with its own expiry and cost.', 'كل سطر تستلمه يصير تشغيلة في الفرع اللي تختاره، بتاريخ انتهائه وتكلفته.', { popular: 1 }],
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

  ['topic-stock', 'Adding a batch', 'إضافة تشغيلة', 'Add the batch number, expiry, quantity and unit cost. Selling follows the earliest expiry first.', 'أضف رقم التشغيلة وتاريخ الانتهاء والكمية وتكلفة الحبة، والبيع يمشي على الأقرب انتهاءً أول.', { popular: 2 }],
  ['topic-stock', 'How do I add a new batch with its expiry date?', 'كيف أضيف تشغيلة جديدة بتاريخ انتهائها؟', 'Open Stock › Batches › Add batch. Pick the product and branch, type the batch number and expiry (Hijri or Gregorian), then the quantity and unit cost.', 'افتح المخزون › التشغيلات › إضافة تشغيلة. اختر المنتج والفرع، واكتب رقم التشغيلة وتاريخ الانتهاء (هجري أو ميلادي)، وبعدها الكمية وتكلفة الحبة.', { top: 3, leadFromBody: true }],
  ['topic-stock', 'Why does the assistant suggest less than market demand?', 'ليش المساعد يقترح كمية أقل من طلب السوق؟', 'The assistant lists only your surplus: stock minus what you need for your target cover days and safety stock. Market demand only caps it.', 'المساعد يعرض الفائض بس: المخزون ناقص اللي تحتاجه لأيام التغطية ومخزون الأمان. طلب السوق بس يحدّ الكمية.', { top: 2, leadFromBody: true, relatedIds: ['art-034', 'art-039', 'art-040'] }],
  // art-034: fully structured from Figma 156:4303 (decision 67); the example keeps the seed's syringes (decision 27).
  ['topic-stock', 'How the assistant works out quantities', 'كيف يحسب المساعد الكمية؟',
    'You have 900 boxes of 5 ml syringes and sell 20 a day. Target cover is 30 days and safety stock 7 days, so you need 740 boxes. The surplus is 160, and the market asked for 400 last month, so it suggests listing 160.',
    'عندك 900 علبة سرنجات 5 مل وتبيع 20 علبة باليوم. التغطية المستهدفة 30 يوم ومخزون الأمان 7 أيام، يعني تحتاج 740 علبة. الفائض 160 علبة، والسوق طلب 400 علبة الشهر اللي فات، فيقترح تعرض 160 علبة.',
    {
      lead: t('The assistant reviews every product daily and compares your stock with your sales and market demand. You can open any number it shows to see how it was worked out.', 'المساعد يراجع كل صنف كل يوم، ويقارن مخزونك بمبيعاتك وبطلب السوق. كل رقم يعرضه تقدر تفتحه وتشوف حسبته.'),
      stepsTitle: t('The steps it follows', 'الخطوات اللي يمشي عليها'),
      steps: [
        t('Works out your average daily sales over 30 and 90 days, and the trend.', 'يحسب متوسط بيعك اليومي لآخر 30 و90 يوم، ويشوف الاتجاه.'),
        t('Works out days of cover: stock ÷ average daily sales.', 'يحسب أيام التغطية: المخزون ÷ متوسط البيع اليومي.'),
        t('Subtracts what you need: target cover and safety stock from Settings.', 'يطرح اللي تحتاجه: أيام التغطية المستهدفة ومخزون الأمان من الإعدادات.'),
        t('Lists the surplus up to market demand, earliest-expiring batches first.', 'يعرض الفائض بحدود طلب السوق، والتشغيلات الأقرب انتهاءً أول.'),
      ],
      formula: { title: t('The formula', 'المعادلة'), body: t('Surplus = stock − (cover days × average daily sales) − safety stock', 'الفائض = المخزون − (أيام التغطية × متوسط البيع اليومي) − مخزون الأمان') },
      exampleFromBody: true, updatedAt: H(3, 6), readMinutes: 4, relatedIds: ['art-039', 'art-040', 'art-035', 'art-041'],
    }],
  // art-035, 039, 040, 041: renamed to the Figma "Related articles" titles (map §5.3 Q10).
  ['topic-stock', 'Why are earliest-expiring batches listed first?', 'ليش التشغيلة الأقرب انتهاءً تنعرض أول؟', 'So nothing expires on your shelf: orders and listings take stock from the batch that expires first, then the one received first.', 'عشان ما ينتهي شي عندك: الطلبات والعروض تسحب من التشغيلة اللي تنتهي أول، وبعدها اللي انستلمت أول.'],
  ['topic-stock', 'Writing off expired stock', 'إتلاف المخزون المنتهي', 'Expired batches can’t be sold. Write them off with a reason; the loss shows in Reports.', 'التشغيلات المنتهية ما تنباع، أتلفها مع السبب، والخسارة تطلع في التقارير.'],
  ['topic-stock', 'Transfers between branches', 'التحويل بين الفروع', 'Move a batch or part of it to another branch. Both branches see the movement.', 'انقل تشغيلة أو جزء منها لفرع ثاني، والفرعين يشوفون الحركة.'],
  ['topic-stock', 'Monthly stock count', 'الجرد الشهري', 'Count each batch and save the difference as an adjustment with a reason.', 'اجرد كل تشغيلة واحفظ الفرق كتعديل مع السبب.'],
  ['topic-stock', 'What are days of cover?', 'وش معنى أيام التغطية؟', 'Days of cover = stock ÷ average daily sales: how many days your stock lasts. When it falls below your lead time plus safety stock, the assistant suggests a reorder.', 'أيام التغطية = المخزون ÷ متوسط البيع اليومي، يعني كم يوم يكفيك مخزونك. وإذا نزلت تحت مدة التوريد مع مخزون الأمان، المساعد يقترح تعيد الطلب.'],
  ['topic-stock', 'How do I change the assistant’s limits?', 'كيف أعدّل حدود المساعد؟', 'Go to Settings › Assistant thresholds and set target cover days, lead time, safety stock, the near-expiry window and your minimum margin. The assistant uses them from its next run.', 'من الإعدادات › حدود المساعد الذكي حدد أيام التغطية ومدة التوريد ومخزون الأمان وفترة قرب الانتهاء وأقل هامش ربح، والمساعد يمشي عليها من المراجعة الجاية.'],
  ['topic-stock', 'How does the assistant suggest a price?', 'كيف يقترح المساعد سعر العرض؟', 'It starts from the market median and never goes under your cost plus your minimum margin. For batches close to expiry it adds a discount, up to your maximum. You can accept, edit or dismiss the suggestion.', 'يبدأ من متوسط سعر السوق، وما ينزل تحت تكلفتك مع أقل هامش ربح. وللتشغيلات القريبة من الانتهاء يضيف خصم لحد أعلى نسبة حددتها، وتقدر تقبل الاقتراح أو تعدّله أو تتجاهله.'],

  ['topic-invoices', 'When do I get paid for an order I sold?', 'متى يوصلني مبلغ طلب بعته؟', 'Bank transfers arrive when the buyer pays. Card payments settle in 2 working days. On 30-day terms the buyer pays by the due date on the invoice.', 'التحويل البنكي يوصل أول ما يدفع المشتري، ومدفوعات البطاقة تنزل خلال يومين عمل. وبالآجل 30 يوم يدفع المشتري قبل تاريخ الاستحقاق اللي في الفاتورة.', { top: 4, leadFromBody: true }],
  ['topic-invoices', 'Overdue invoice', 'فاتورة متأخرة', 'Send a reminder by WhatsApp or email from the invoice page. We mark late payers on their profile.', 'أرسل تذكير بالواتساب أو الإيميل من صفحة الفاتورة، ونعلّم على المتأخرين في ملفهم.', { popular: 3 }],
  ['topic-invoices', 'E-invoices and the QR code', 'الفاتورة الإلكترونية ورمز QR', 'Every sales invoice is reported electronically and carries a QR code.', 'كل فاتورة بيع تنرفع إلكترونياً وفيها رمز QR.'],
  ['topic-invoices', 'Recording a payment', 'تسجيل دفعة', 'Record the amount, method and reference. The invoice closes when it is paid in full.', 'سجّل المبلغ وطريقة الدفع والمرجع، والفاتورة تتقفل إذا انسددت كاملة.'],
  ['topic-invoices', 'Paying a provider invoice', 'دفع فاتورة مزوّد', 'Pay by bank transfer or the company card from the invoice. The status shows the transfer in progress.', 'ادفع بتحويل بنكي أو بطاقة المنشأة من الفاتورة، والحالة توريك إن التحويل قيد التنفيذ.'],
  ['topic-invoices', 'Sending an invoice to the buyer', 'إرسال الفاتورة للمشتري', 'Send by WhatsApp, email or SMS, or print it. We show when it was opened.', 'أرسلها بالواتساب أو الإيميل أو رسالة نصية، أو اطبعها، ونوريك متى انفتحت.'],
  ['topic-invoices', 'Credit notes for returns', 'إشعارات الدائن للمرتجعات', 'An accepted return creates a credit note that lowers what you owe the provider.', 'المرتجع المقبول يطلع له إشعار دائن ينقّص المبلغ اللي عليك للمزوّد.'],
  ['topic-invoices', 'Changing the IBAN', 'تغيير الآيبان', 'Update the IBAN in Settings › Payment. For your safety we confirm the change by SMS.', 'حدّث الآيبان من الإعدادات › الدفع، وعشان أمانك نأكد التغيير برسالة.'],
]

/**
 * Structured fields (map §5.1 A): lead, stepsTitle, steps[], formula{title, body}, example (all {ar, en}), updatedAt,
 * readMinutes, relatedIds, popularOrder (chips: popular && !top), topOrder (FAQ). Articles without them render `body`.
 * flags: popular (true | chip order), top (FAQ order), leadFromBody (the FAQ answer = body), exampleFromBody.
 */
const DEFAULT_UPDATED = H(1, 6) // 1 Jumada II 1448
export const articles = A.map(([topicId, en, ar, bodyEn, bodyAr, flags = {}], i) => {
  const body = t(bodyEn, bodyAr)
  const row = {
    id: `art-${String(i + 1).padStart(3, '0')}`, topicId, title: t(en, ar), body, popular: !!flags.popular, top: !!flags.top,
    updatedAt: flags.updatedAt ?? DEFAULT_UPDATED, readMinutes: flags.readMinutes ?? 2,
  }
  if (typeof flags.popular === 'number') row.popularOrder = flags.popular
  if (typeof flags.top === 'number') row.topOrder = flags.top
  if (flags.lead) row.lead = flags.lead
  else if (flags.leadFromBody) row.lead = body
  for (const k of ['stepsTitle', 'steps', 'formula', 'relatedIds']) if (flags[k]) row[k] = flags[k]
  if (flags.exampleFromBody) row.example = body
  return row
})

// frame: Help 161:14475 (tickets) · Ticket 161:20380
export const tickets = [
  {
    id: 'TCK-0142', subject: t('Short shipment from Al Waha', 'شحنة ناقصة من الواحة'), topicId: 'topic-receiving', orderRef: { type: 'purchaseOrder', id: 'PO-1448-116' },
    description: t('The PO-1448-116 shipment from Al Waha arrived 2 cartons of sterile gauze short, and I want to know how to log it.', 'وصلتنا شحنة أمر الشراء PO-1448-116 من الواحة ناقصة 2 كرتون شاش معقّم، وأبي أعرف كيف أسجّل النقص.'),
    attachments: [], channels: ['whatsapp', 'email'], sentVia: { whatsapp: { at: HT(24, 6, '12:00') }, sms: null, email: { at: HT(24, 6, '12:00') }, printed: false },
    byUserId: null, branchId: 'br-nakheel',
    status: 'in-progress', createdAt: HT(24, 6, '12:00'), lastReplyAt: DT(TODAY, '08:40'), channel: { whatsapp: phone(5, 7721), email: 'purchasing@alrayhan-pharma.example' },
  },
  {
    id: 'TCK-0137', subject: t('Changing the IBAN', 'تغيير الآيبان'), topicId: 'topic-invoices', orderRef: null,
    description: t('I want to change the IBAN we get paid on.', 'أبي أغيّر الآيبان اللي تنزل عليه فلوسنا.'),
    attachments: [], channels: ['whatsapp', 'email'], sentVia: { whatsapp: { at: HT(20, 6, '10:00') }, sms: null, email: { at: HT(20, 6, '10:00') }, printed: false },
    byUserId: null, branchId: 'br-nakheel',
    status: 'resolved', createdAt: HT(20, 6, '10:00'), lastReplyAt: DT(YESTERDAY, '13:00'), closedAt: DT(YESTERDAY, '13:00'), channel: { whatsapp: phone(5, 7721), email: 'purchasing@alrayhan-pharma.example' },
  },
]

/** Nabdi Supply support contact (placeholders). */
export const helpContact = {
  whatsapp: phone(3, 210), repliesWithinMin: 10, phone: '920 000 000', email: 'support@nabdi-supply.example',
  // the text is built in the UI with formatClockWords: «من الأحد إلى الخميس، من 8 الصبح إلى 10 الليل» (decision 67)
  hours: { days: ['sun', 'thu'], from: '08:00', to: '22:00' },
}
