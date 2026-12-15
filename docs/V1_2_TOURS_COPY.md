# v1.2 guided tours: all copy (AR / EN)

Generated from `messages/{ar,en}/<namespace>.json › tours` and `src/components/tours/flows/*.js`. Runner copy: `common.json › tours`.

## Runner and entry points (common.tours)

| key | AR | EN |
|---|---|---|
| step | الخطوة {n} من {total} | Step {n} of {total} |
| stepOf | الخطوة {n} من {total} · {step} | Step {n} of {total} · {step} |
| waiting | ننتظرك تسويها… | Waiting for you… |
| looking | ندوّر على المكان… | Finding it… |
| keysHint | اضغط ← للخطوة الجاية. | Press → for the next step. |
| end | إنهاء الجولة | End tour |
| close | إغلاق | Close |
| back | السابق | Back |
| next | التالي | Next |
| finish | خلّصت | Finish |
| skip | تخطّ الخطوة | Skip step |
| again | عيد الجولة | Take it again |
| allTours | كل الجولات | All tours |
| ok | طيب | OK |
| roles | مين يقدر يسويها | Who can do it |
| doneTitle | كفو! خلّصت الجولة | Nice! Tour finished |
| missingTitle | ما لقينا هذا العنصر | We couldn't find this |
| missingText | يمكن ما فيه بيانات له هنا، أو ما يظهر لدورك. تقدر تتخطى الخطوة أو تنهي الجولة. | There may be no data for it here, or it isn't shown for your role. Skip the step or end the tour. |
| deniedTitle | هذي الجولة مو لدورك | This tour isn't for your role |
| deniedText | دورك ما يقدر يسوي هذي المهمة. هذي الأدوار تقدر: | Your role can't do this task. These roles can: |
| card.title | جولات تعريفية | Guided tours |
| card.description | جولات قصيرة تمشي معك خطوة بخطوة على الشاشات الحقيقية. كل جولة مكتوب عليها مين يقدر يسويها. | Short tours that walk you through real tasks on the real screens, step by step. Each one says who can do it. |
| card.all | الكل | All |
| card.filter | فلتر حسب القسم | Filter by module |
| card.minutes | {count, plural, one {دقيقة} two {دقيقتين} few {# دقايق} many {# دقيقة} other {# دقيقة}} | {count, plural, one {# min} other {# min}} |
| card.steps | {count, plural, one {خطوة} two {خطوتين} few {# خطوات} many {# خطوة} other {# خطوة}} | {count, plural, one {# step} other {# steps}} |
| card.start | ابدأ الجولة | Start tour |
| card.again | عيدها | Take again |
| card.done | خلّصتها | Done |
| card.started | بديتها | Started |
| card.empty | ما فيه جولات لدورك في هذا القسم. | No tours for your role in this module. |
| showMe | وريني في النظام | Show me in the app |
| quickTour | جولة سريعة | Quick tour |
| intro.title | أول مرة هنا؟ | New here? |
| intro.text | خذ جولة سريعة على لوحة التحكم، وبعدها تلقى جولة لكل مهمة في «المساعدة › جولات تعريفية». | Take a quick tour of the dashboard. Then find a tour for every task in Help › Guided tours. |
| intro.start | ابدأ الجولة | Start the tour |
| intro.dismiss | مو الحين | Not now |

## dashboard.read: اقرأ لوحة التحكم / Read the dashboard

Roles: Admin, Purchasing, Stock, Sales, Accountant · 8 steps · about 2 min · quick tour on /dashboard, /dashboard/*

| step | AR | EN |
|---|---|---|
| summary | جولة سريعة على الأرقام وأقسام «المشتريات» و«المبيعات» وتوصيات المساعد. ما تغيّر شي في البيانات. | A quick look at your numbers, the Purchasing and Sales tabs and the assistant’s recommendations. Nothing changes. |
| kpis | **أرقامك بنظرة**: هنا قيمة المخزون والمبيعات والربح وقرب الانتهاء. اضغط التالي. | **Your numbers at a glance**: Stock value, sales, profit and near-expiry value. Press Next. |
| purchasing | **قسم المشتريات**: اضغط «المشتريات» عشان تشوف اللي يخص الشراء. | **Purchasing tab**: Press Purchasing to see what needs you on the buying side. |
| decisions | **تحتاج قرارك**: هنا «تحتاج قرارك»: أشياء تنتظرك في الشراء. اضغط التالي. | **Needs your decision**: This is Needs your decision: buying items waiting for you. Press Next. |
| sales | **قسم المبيعات**: اضغط «المبيعات» عشان تشوف اللي يخص البيع. | **Sales tab**: Press Sales to see the selling side. |
| incoming | **طلبات تنتظر ردّك**: هنا «طلبات تسعير تحتاج ردّك» من المشترين. اضغط التالي. | **Waiting for your offer**: These are RFQs waiting for your offer from buyers. Press Next. |
| overview | **ارجع للنظرة العامة**: اضغط «نظرة عامة» عشان ترجع للتوصيات. | **Back to the overview**: Press Overview to go back to the recommendations. |
| rec (needs assistant) | **افتح توصية**: هذي «توصيات المساعد الذكي». اضغط التوصية عشان تشوف حسبتها. | **Open a recommendation**: These are the Smart assistant recommendations. Press this one to see the math. |
| math (needs assistant) | **حسبة التوصية**: هنا المساعد يشرح ليش اقترح هالرقم وأثره على الربح. سكّرها لما تخلّص. | **The math behind it**: The assistant explains why it suggests this number and what it does to profit. Close it when you’re done. |
| done | شفت أرقامك وأقسام اللوحة الثلاثة وفتحت توصية. ما تغيّر شي في بيانات التجربة. | You saw your numbers, the three dashboard tabs and opened a recommendation. The demo data didn’t change. |

## stock.addBatch: أضف تشغيلة جديدة / Add a new batch

Roles: Stock, Purchasing, Sales, Admin · 11 steps · about 3 min · quick tour on /stock, /stock/batches, /stock/products/:id · «وريني في النظام» on art-031, art-032

| step | AR | EN |
|---|---|---|
| summary | تضيف تشغيلة لمنتج موجود: رقمها وكميتها وتكلفتها وسعرها وتاريخ انتهائها. تضيف تشغيلة حقيقية على بيانات التجربة. | Add a batch to an existing product: its number, quantity, cost, price and expiry date. Adds a real batch to the demo data. |
| open | **افتح نموذج التشغيلة**: اضغط «أضف تشغيلة» عشان تفتح النموذج. | **Open the batch form**: Press Add batch to open the form. |
| product | **اختر المنتج**: من «المنتج» اختر المنتج اللي وصلتك منه التشغيلة. | **Choose the product**: In Product, choose the product this batch is for. |
| batchNo | **رقم التشغيلة**: اكتب «رقم التشغيلة» زي ما هو على الكرتون، رقم جديد ما سجّلته قبل، وبعدها اضغط التالي. | **Batch number**: Type the Batch number as printed on the carton, a new one you haven’t used, then press Next. |
| branch | **الفرع**: تأكد من «الفرع» اللي بتدخل فيه التشغيلة، واضغط التالي. | **Branch**: Check the Branch the batch goes into, then press Next. |
| qty | **الكمية**: اكتب «الكمية» اللي وصلتك، وبعدها اضغط التالي. | **Quantity**: Type the Quantity you received, then press Next. |
| cost | **التكلفة**: اكتب تكلفة الوحدة اللي دفعتها، وبعدها اضغط التالي. | **Cost**: Type the Unit cost you paid, then press Next. |
| price | **سعر البيع**: اكتب «سعر البيع» للوحدة، لازم يكون أعلى من التكلفة. وبعدها اضغط التالي. | **Selling price**: Type the Selling price per unit. It must be above the cost. Then press Next. |
| expiry | **تاريخ الانتهاء**: اضغط «تاريخ الانتهاء» واختر التاريخ اللي على الكرتون. | **Expiry date**: Press Expiry date and pick the date on the carton. |
| save | **احفظ التشغيلة**: راجع الملخص تحت، واضغط «احفظ التشغيلة». | **Save the batch**: Check the summary below and press Save batch. |
| movements | **شوف الحركات**: اضغط «الحركات» عشان تشوف التشغيلة اللي أضفتها. | **Open Movements**: Press Movements to see the batch you added. |
| result | **هذي تشغيلتك**: الحركات مرتبة من الأحدث، وتشغيلتك هنا كـ«استلام» بكميتها وفرعها. إذا ما شفتها، ابحث برقمها. | **Here is your batch**: Movements are newest first; your batch is here as Received, with its quantity and branch. If you don’t see it, search for its number. |
| done | أضفت تشغيلة جديدة، وزاد مخزون المنتج بكميتها في الفرع اللي اخترته. سجّلناها في «الحركات» كـ«استلام»، والمساعد يحسب ربحها من التكلفة والسعر اللي كتبتها. | You added a new batch, and the product’s stock went up by its quantity at the branch you chose. It is recorded in Movements as Received, and the assistant works out its profit from the cost and price you entered. |

## stock.writeOff: أتلف تشغيلة قربت تنتهي / Write off a near-expiry batch

Roles: Stock, Purchasing, Sales, Admin · 9 steps · about 2 min · quick tour on /stock/near-expiry, /stock/movements · «وريني في النظام» on art-036

| step | AR | EN |
|---|---|---|
| summary | تفتح التشغيلات اللي قربت تنتهي وتسجّل إتلاف وحدة منها مع السبب. يسجّل إتلاف حقيقي على بيانات التجربة. | Open the batches that are close to expiry and record a write-off with a reason. Records a real write-off on the demo data. |
| tab | **افتح قرب الانتهاء**: اضغط «قرب الانتهاء» عشان تشوف التشغيلات اللي قربت تنتهي. | **Open Near expiry**: Press Near expiry to see the batches that expire soon. |
| pill | **صفِّ القائمة**: اضغط «قرب الانتهاء» هنا عشان تشوف اللي ما انتهت بعد، أقربها انتهاء فوق. | **Filter the list**: Press Near expiry here to see the ones not expired yet, soonest first. |
| menu | **خيارات التشغيلة**: اضغط ⋯ في سطر أول تشغيلة، واختر «سجّل إتلاف». | **Batch options**: Press ⋯ on the first batch row and choose Record write-off. |
| batch | **التشغيلة**: هذي «التشغيلة» اللي اخترتها. تقدر تغيّرها من هنا، واضغط التالي. | **Batch**: This is the Batch you picked. You can change it here; press Next. |
| qty | **الكمية**: عبّينا «الكمية» بكل اللي تقدر تتلفه. غيّرها إذا تبي، وبعدها اضغط التالي. | **Quantity**: We filled Quantity with all you can write off. Change it if you like, then press Next. |
| reason | **السبب**: اختر «السبب»، مثل «تالفة» أو «انتهت صلاحيتها»، واضغط التالي. | **Reason**: Choose a Reason, such as Damaged or Expired, then press Next. |
| confirm | **سجّل الإتلاف**: شوف الخسارة بالتكلفة في الملخص، واضغط «سجّل الإتلاف». | **Record the write-off**: Check the loss at cost in the summary and press Record write-off. |
| movements | **شوف الحركات**: اضغط «الحركات» عشان تشوف الإتلاف. | **Open Movements**: Press Movements to see the write-off. |
| result | **هذا الإتلاف**: الحركات مرتبة من الأحدث، والإتلاف اللي سجّلته هنا كـ«إتلاف» والكمية بالسالب. إذا ما شفته، ابحث برقم التشغيلة. | **Here is the write-off**: Movements are newest first; your write-off is here as Write-off, with a negative quantity. If you don’t see it, search for the batch number. |
| done | سجّلت إتلاف التشغيلة، ونقص مخزونها بالكمية اللي كتبتها. الخسارة محسوبة بالتكلفة، وتلقى الإتلاف في «الحركات». | You wrote off the batch and its stock went down by the quantity you entered. The loss is counted at cost; you will find the write-off in Movements. |

## assistant.listOnMarket: اعرض الكمية الزايدة بالسوق / List your extra stock on the market

Roles: Stock, Purchasing, Sales, Admin · 7 steps · about 2 min · quick tour on /assistant · «وريني في النظام» on art-033

| step | AR | EN |
|---|---|---|
| summary | تقرأ توصية «اعرض بالسوق» وحسبتها، وتقبلها. القبول ينشر العرض بالسوق على طول، مو مسودة. ينشر عرض حقيقي على بيانات التجربة. | Read a List recommendation and its math, then accept it. Accepting publishes the listing on the market at once, not as a draft. Publishes a real listing on the demo data. |
| type | **توصيات العرض**: اضغط «اعرض بالسوق» عشان تشوف توصيات الكمية الزايدة عن حاجتك. | **List recommendations**: Press List to see the stock you hold beyond what you need. |
| card | **هذي التوصية**: كل بطاقة فيها الكمية والسعر والربح المتوقع، وقد إيش المساعد واثق. اضغط التالي. | **The recommendation**: Each card shows the quantity, price, expected profit and how sure the assistant is. Press Next. |
| math | **شوف الحسبة**: اضغط «شوف الحسبة» عشان تعرف ليش اقترح هالكمية وهالسعر. | **See the math**: Press See the math to learn why it suggests this quantity and price. |
| read | **الحسبة**: هنا الأرقام اللي اعتمد عليها: مخزونك، بيعك اليومي، والسعر بالسوق. اقرأها واضغط التالي. | **The math**: These are the numbers behind it: your stock, daily sales and the market price. Read them and press Next. |
| accept | **اعرضها بالسوق**: إذا اقتنعت اضغط «اعرضها بالسوق». ينشر العرض بالسوق على طول، مو مسودة. | **List on market**: If it makes sense, press List on market. It publishes the listing at once, not as a draft. |
| history | **افتح السجل**: اضغط «السجل» عشان تشوف وش صار للتوصية. | **Open History**: Press History to see what happened to the recommendation. |
| result | **في السجل**: أول سطر هو التوصية اللي قبلتها، ونتيجتها «مقبولة». | **In History**: The first row is the recommendation you accepted, marked Accepted. |
| done | قبلت التوصية، وانعرضت الكمية بالسوق على طول بالسعر المقترح. المشترين يشوفونها الحين، والتوصية انتقلت للسجل كـ«مقبولة». | You accepted the recommendation and the quantity is now listed on the market at the suggested price. Buyers can see it now. The recommendation moved to History as Accepted. |

## assistant.nearExpiry: خفّض سعر تشغيلة قربت تنتهي / Discount a near-expiry batch

Roles: Stock, Purchasing, Sales, Admin · 9 steps · about 3 min · quick tour on /assistant · «وريني في النظام» on art-034, art-041

| step | AR | EN |
|---|---|---|
| summary | من «قرب الانتهاء» تفتح توصية خصم، تقرأ الحسبة، تعدّل الخصم وتطبّقه. يطبّق التعديل على بيانات التجربة. | From Near expiry, open a discount card, read the math, change the discount and apply it. Applies the change on the demo data. |
| discounts | **توصيات قرب الانتهاء**: اضغط «طبّق الخصومات المقترحة» عشان تفتح توصيات التشغيلات اللي قربت تنتهي. | **Near-expiry recommendations**: Press Apply suggested discounts to open the assistant’s cards for batches that expire soon. |
| card | **التوصية**: هذي توصية خصم لتشغيلة قربت تنتهي: كم الخصم والسعر الجديد والربح المتوقع. اضغط التالي. | **The recommendation**: This is a discount card for a batch close to expiry: the discount, the new price and the expected profit. Press Next. |
| math | **شوف الحسبة**: اضغط «شوف الحسبة». | **See the math**: Press See the math. |
| read | **اقرأ الحسبة**: هنا كم باقي على الانتهاء، وكم تبيع باليوم، والربح لو بعتها والخسارة لو ما انباعت. اضغط التالي. | **Read the math**: Here are the days left, daily sales, the profit if it sells and the loss if it doesn’t. Press Next. |
| edit | **عدّل الرقم**: إذا تبي رقم غير المقترح، اضغط «عدّل». | **Change the number**: If you want another number than the suggestion, press Edit. |
| fields | **غيّر الرقم**: غيّر نسبة الخصم، والملخص يتحدّث معك. لازم تغيّر الرقم عشان يشتغل زر التطبيق. بعدها اضغط التالي. | **Your number**: Change the discount; the summary updates as you type. The apply button only works once the number changes. Then press Next. |
| submit | **طبّقها**: اضغط زر التأكيد تحت، مثل «طبّق الخصم». | **Apply it**: Press the confirm button below, such as Apply discount. |
| history | **افتح السجل**: اضغط «السجل». | **Open History**: Press History. |
| result | **في السجل**: أول سطر هو التوصية اللي عدّلتها، ونتيجتها «معدّلة». | **In History**: The first row is the recommendation you edited, marked Edited. |
| done | طبّقت التوصية بالرقم اللي عدّلته. تغيّر سعر التشغيلة وعرضها بالسوق، والتوصية انتقلت للسجل كـ«معدّلة». | You applied the discount with your number. The batch price and its market listing changed. The recommendation moved to History as Edited. |

## assistant.dismiss: تجاهل توصية / Dismiss a recommendation

Roles: Stock, Purchasing, Sales, Admin · 6 steps · about 1 min · quick tour on /assistant, /assistant/history

| step | AR | EN |
|---|---|---|
| summary | تتجاهل توصية ما تناسبك وتقول السبب عشان المساعد يتعلّم. يتجاهلها فعلياً على بيانات التجربة. | Dismiss a card that doesn’t suit you and say why, so the assistant learns. Dismisses it for real on the demo data. |
| card | **التوصية**: هذي أول توصية عندك. إذا ما تناسبك تقدر تتجاهلها. اضغط التالي. | **The recommendation**: This is your first card. If it doesn’t suit you, you can dismiss it. Press Next. |
| dismiss | **تجاهل**: اضغط «تجاهل». | **Dismiss**: Press Dismiss. |
| reason | **السبب**: اختر «السبب» اللي يناسبك، واضغط التالي. | **Reason**: Choose the Reason that fits, then press Next. |
| submit | **أكّد**: اضغط «تجاهل» عشان تشيل التوصية. | **Confirm**: Press Dismiss to remove the card. |
| history | **افتح السجل**: اضغط «السجل». | **Open History**: Press History. |
| result | **في السجل**: أول سطر هو التوصية اللي تجاهلتها، ونتيجتها «متجاهلة». | **In History**: The first row is the recommendation you dismissed, marked Dismissed. |
| done | تجاهلت التوصية وما بتطلع لك مرة ثانية لين تتغيّر الأرقام. سجّلنا السبب، والمساعد يستفيد منه في توصياته الجاية. | You dismissed the recommendation. It won’t come back until the numbers change, and the assistant uses your reason for its next cards. |

## rfq.send: أرسل طلب تسعير / Send a request for prices

Roles: Purchasing, Sales, Admin · 9 steps · about 3 min · quick tour on /rfq, /rfq/new · «وريني في النظام» on art-007

| step | AR | EN |
|---|---|---|
| summary | تختار المنتج والكمية وترسل الطلب للمزوّدين عشان يقدّمون عروضهم. يرسل طلب حقيقي على بيانات التجربة. | Pick a product and quantity and send the request so providers can make offers. Sends a real request on the demo data. |
| open | **ابدأ طلب جديد**: اضغط «طلب تسعير جديد» عشان تفتح نموذج الطلب. | **Start a new request**: Press New RFQ to open the request form. |
| product | **اختر المنتج**: من «المنتج» اختر المنتج اللي تبي له أسعار. | **Choose the product**: In Product, choose the product you want prices for. |
| qty | **اكتب الكمية**: اكتب «الكمية» اللي تحتاجها، وبعدها اضغط التالي. | **Enter the quantity**: Type the Quantity you need, then press Next. |
| target (optional) | **السعر المستهدف**: هذا «السعر المستهدف»، نعبيه لك من آخر سعر شريت فيه. تقدر تغيّره أو تخليه، واضغط التالي. | **Target price**: This is the Target price, filled from the last price you paid. Change it or keep it, then press Next. |
| recipients | **مين يقدّم عروض**: اختر «السوق كله» أو «مزوّدين محددين». الافتراضي السوق كله، واضغط التالي. | **Who can send offers**: Choose Whole market or Chosen providers. Whole market is the default; press Next. |
| delivery | **التوصيل والمواعيد**: تأكد من الفرع في «يوصل لـ»، وتاريخ «يوصل قبل» و«آخر موعد للعروض»، واضغط التالي. | **Delivery and dates**: Check the branch in Deliver to, and the Deliver by and Offers close dates, then press Next. |
| send | **أرسل الطلب**: اضغط «أرسل الطلب». نراجع النموذج ونعرض لك ملخص الطلب. | **Send the request**: Press Send RFQ. We check the form and show you a summary. |
| confirm | **أكّد الإرسال**: راجع الملخص واضغط «أرسل الطلب» عشان يوصل للمزوّدين. بعد الإرسال ما تقدر تعدّل الطلب. | **Confirm**: Check the summary and press Send RFQ to send it to providers. You can't edit it after sending. |
| sent | **وصل طلبك**: هذا طلبك الجديد في «طلباتي» بحالة «مرسل». أول ما توصل عروض تتغيّر حالته إلى «وصلت عروض». | **Your request is out**: This is your new RFQ in My RFQs, with the status Sent. When offers arrive it changes to Offers in. |
| done | أرسلت طلب تسعير جديد، وتلقاه في «طلباتي» بحالة «مرسل». المزوّدون يقدرون يقدّمون عروضهم لين «آخر موعد للعروض»، وتقارنها بعدين في «مقارنة الأسعار». | You sent a new RFQ. You will find it in My RFQs with the status Sent. Providers can send offers until the Offers close date; then you compare them in Compare prices. |

## rfq.offer: قدّم عرض على طلب وارد / Answer an incoming RFQ with an offer

Roles: Purchasing, Sales, Admin · 6 steps · about 2 min · quick tour on /rfq/incoming · «وريني في النظام» on art-030

| step | AR | EN |
|---|---|---|
| summary | تفتح طلب تسعير وصلك من مشتري، تراجع الكميات والأسعار والتشغيلات، وترسل عرضك. يرسل عرض حقيقي على بيانات التجربة. | Open a request a buyer sent you, check the quantities, prices and batches, and send your offer. Sends a real offer on the demo data. |
| tab | **افتح الطلبات الواردة**: اضغط «الطلبات الواردة» عشان تشوف الطلبات اللي وصلتك من المشترين. | **Open Incoming RFQs**: Press Incoming RFQs to see the requests buyers sent you. |
| row | **اختر طلب**: اضغط على الطلب اللي حالته «بانتظار عرضك» عشان تفتح نموذج العرض. | **Pick a request**: Press a request with the status Awaiting your offer to open the offer form. |
| line | **راجع كل منتج**: عبّينا لك «الكمية» والسعر و«التشغيلة» اللي تنتهي أول. غيّر اللي تبي، واضغط التالي. | **Check each product**: We filled in the Quantity, the price and the Batch that expires first. Change what you need, then press Next. |
| terms | **التوصيل والصلاحية**: اختر «التوصيل خلال» وتاريخ «العرض صالح لين»، واضغط التالي. | **Delivery and validity**: Choose Delivery within and the Offer valid until date, then press Next. |
| send | **أرسل العرض**: راجع الإجمالي تحت، واضغط «أرسل العرض». | **Send the offer**: Check the total at the bottom and press Send offer. |
| sent | **وصل عرضك**: عدّاد «عروض قدّمتها» زاد واحد، والطلب في الجدول صارت حالته «قدّمت عرض». | **Your offer is out**: Offers sent went up by one, and the request in the table now shows Offer sent. |
| done | أرسلت عرضك للمشتري. الطلب صارت حالته «قدّمت عرض» في «الطلبات الواردة»، وزاد عدّاد «عروض قدّمتها» واحد. لو رسا الطلب عليك يطلع لك أمر بيع في «طلبات البيع» لمن يشوفها. | Your offer went to the buyer. The request now shows Offer sent in Incoming RFQs, and Offers sent went up by one. If the buyer awards it to you, a sales order shows up in Sales orders for those who handle them. |

## compare.award: قارن العروض ورسّها، ولو تبي جزّئها / Compare offers and award, split if you like

Roles: Purchasing, Admin · 10 steps · about 4 min · quick tour on /compare, /compare/:id · «وريني في النظام» on art-008, art-009

| step | AR | EN |
|---|---|---|
| summary | تقارن عروض المزوّدين على طلب تسعير، ترسّي جزء من المنتجات على عرض جزئي والباقي على أفضل عرض كامل. ينشئ أوامر شراء حقيقية على بيانات التجربة. | Compare providers’ offers on an RFQ, award some products to a partial offer and the rest to the best full offer. Creates real purchase orders on the demo data. |
| open | **افتح طلب فيه عروض**: اضغط على الطلب اللي فيه أكثر عروض عشان تقارنها. | **Open an RFQ with offers**: Press the RFQ with the most offers to compare them. |
| offers | **العروض الكاملة**: كل بطاقة عرض يغطي كل المنتجات. السعر الأخضر هو الأرخص للمنتج، و«اقتراح المساعد» أفضل إجمالي. اضغط التالي. | **Full offers**: Each card is an offer that covers every product. A green price is the cheapest for that product, and Assistant pick is the best total. Press Next. |
| partial | **العروض الجزئية**: هذي عروض تغطي جزء من المنتجات. ترسّي عليها اللي تغطيه، والباقي على عرض ثاني. اضغط التالي. | **Partial offers**: These offers cover only some products. You can award what they cover and the rest to another offer. Press Next. |
| partialMenu | **افتح خيارات العرض**: اضغط ⋯ جنب أول عرض جزئي. | **Open the offer’s options**: Press ⋯ next to the first partial offer. |
| partialPick | **رسّي على العرض الجزئي**: اختر «رسّي على هالعرض». | **Award the partial offer**: Choose Award this offer. |
| partialConfirm | **أكّد الجزء الأول**: راجع المنتجات والإجمالي، واضغط «رسّي وأنشئ أمر الشراء». | **Confirm the first part**: Check the products and the total, then press Award and create PO. |
| ordered | **طلبنا جزء**: هنا المنتجات اللي طلبناها ورقم أمر الشراء. الطلب باقي مفتوح للمنتجات الباقية. اضغط التالي. | **Part is ordered**: Here are the products we ordered and the purchase order number. The RFQ stays open for the rest. Press Next. |
| rest | **رسّي الباقي**: اضغط «رسّي على الأفضل» عشان تطلب المنتجات الباقية من أفضل عرض كامل. | **Award the rest**: Press Award the best to order the remaining products from the best full offer. |
| confirm | **أكّد الترسية**: اختر إذا تبلّغ باقي المزوّدين، واضغط «رسّي وأنشئ أمر الشراء». | **Confirm the award**: Choose whether to tell the other providers, then press Award and create PO. |
| awarded | **رسا الطلب**: هذا ملخص الترسية ورقم أمر الشراء. تفتحه من هنا أو من «أوامر الشراء». | **RFQ awarded**: This is the award summary with the purchase order number. Open it from here or from Purchase orders. |
| done | رسّيت الطلب على مزوّدين: أمر شراء للمنتجات اللي في العرض الجزئي، وأمر ثاني للمنتجات الباقية. الطلب انتقل إلى «رسّيناها»، والأوامر تلقاها في «أوامر الشراء». | You awarded the RFQ to two providers: one purchase order for the products in the partial offer and another for the rest. The RFQ moved to Awarded, and the orders are in Purchase orders. |

## purchase-orders.approve: اعتمد أمر شراء أو رجّعه / Approve or send back a purchase order

Roles: Accountant, Admin · 5 steps · about 2 min · quick tour on /purchase-orders/approval · «وريني في النظام» on art-011

| step | AR | EN |
|---|---|---|
| summary | تراجع أمر شراء ينتظر اعتمادك وتعتمده. يعتمد بس الشخص المسمّى في حدود الاعتماد، واللي أنشأ الأمر ما يعتمده بنفسه. يعتمد أمر حقيقي على بيانات التجربة. | Check a purchase order waiting for your approval and approve it. Only the person named in the approval limits can approve, and whoever created the order can’t approve it. Approves a real order on the demo data. |
| tab | **افتح بانتظار الاعتماد**: اضغط «بانتظار الاعتماد» عشان تشوف الأوامر اللي تنتظرك. | **Open Awaiting approval**: Press Awaiting approval to see the orders waiting for you. |
| row | **اختر أمر**: اضغط على أمر ينتظر اعتمادك. تعتمد بس الأوامر اللي أنت معتمدها، وما تقدر تعتمد أمر أنشأته أنت. _Nothing there:_ ما فيه أوامر تنتظر اعتمادك الحين. يعتمد بس الشخص المسمّى للاعتماد في «الإعدادات»، وأول ما يوصلك أمر يطلع هنا. | **Pick an order**: Press an order waiting for your approval. You can only approve orders you’re named for, and never one you created. _Nothing there:_ No orders are waiting for your approval right now. Only the approver named in Settings can approve; when one reaches you, it shows up here. |
| check | **راجع الأمر**: تأكد من المزوّد والمنتجات والإجمالي. لو فيه شي غلط سكّر النافذة، واضغط ⋯ في سطر الأمر واختر «رجّعه للتعديل». اضغط التالي. | **Check the order**: Check the provider, products and total. If something is wrong, close this, press ⋯ on the order’s row and choose Send back for changes. Press Next. |
| approve | **اعتمده**: اضغط «اعتمد الأمر». | **Approve it**: Press Approve order. |
| result | **نقص اللي ينتظرك**: عدّاد «بانتظار اعتمادك» نقص واحد. الأمر راح للمزوّد، أو للمعتمد الثاني لو قيمته فوق حدّك. | **One less waiting**: Awaiting your approval went down by one. The order went to the provider, or to the second approver if it’s over your limit. |
| done | اعتمدت أمر الشراء: راح للمزوّد عشان يقبله، أو للمعتمد الثاني لو قيمته فوق حدّك. عدّاد «بانتظار اعتمادك» نقص واحد. | You approved the purchase order. It went to the provider to accept, or to the second approver if it’s over your limit. Awaiting your approval went down by one. |

## purchase-orders.resubmit: أرسل أمر مرجّع للاعتماد مرة ثانية / Resubmit a sent-back purchase order

Roles: Purchasing, Stock, Accountant, Admin · 5 steps · about 2 min · quick tour on /purchase-orders, /purchase-orders/:id · «وريني في النظام» on art-012

| step | AR | EN |
|---|---|---|
| summary | تفتح أمر شراء رجّعه المعتمد للتعديل، تشوف في السجل مين رجّعه، وترسله للاعتماد مرة ثانية. يغيّر حالة أمر حقيقي على بيانات التجربة. | Open a purchase order the approver sent back for changes, see in the history who sent it back, and resubmit it. Changes a real order on the demo data. |
| tab | **افتح بانتظار الاعتماد**: اضغط «بانتظار الاعتماد». الأوامر المرجّعة تطلع هنا بحالة «مسودة». | **Open Awaiting approval**: Press Awaiting approval. Sent-back orders show here as Draft. |
| row | **افتح الأمر المرجّع**: اضغط على الأمر اللي حالته «مسودة». | **Open the sent-back order**: Press the order with the status Draft. |
| history | **ليش رجع؟**: في «سجل الأمر» تشوف مين رجّعه ومتى. لو ما عاد تحتاجه، تقدر تضغط «ألغِ الأمر» وتنهي الجولة. اضغط التالي. | **Why it came back**: Order history shows who sent it back and when. If you don’t need it any more, press Cancel order and end the tour. Press Next. |
| resubmit | **أرسله مرة ثانية**: اضغط «أرسله للاعتماد مرة ثانية». | **Resubmit it**: Press Resubmit for approval. |
| status | **حالة الأمر**: هنا «حالة الأمر» الجديدة ومين ينتظر يعتمده. | **Order status**: Here is the new Order status and who it’s waiting for. |
| done | أرسلت الأمر للاعتماد مرة ثانية. حالته صارت «بانتظار الاعتماد»، أو «بانتظار قبول المزوّد» لو انعتمد تلقائي، والمعتمد يلقاه عنده. | You resubmitted the order. Its status is now Awaiting approval, or Awaiting provider if it was approved automatically, and the approver can see it. |

## receiving.return: ارفع طلب إرجاع مع السبب / Raise a return with a reason

Roles: Purchasing, Stock, Admin · 8 steps · about 2 min · quick tour on /receiving/receipts, /receiving/returns · «وريني في النظام» on art-019

| step | AR | EN |
|---|---|---|
| summary | تختار سند الاستلام والتشغيلة والكمية، تحدد السبب وطريقة التعويض، وترسل الطلب للمزوّد. يطلّع مخزون حقيقي من بيانات التجربة. | Pick the receipt, batch and quantity, set the reason and compensation, and send the request to the provider. Takes real stock out on the demo data. |
| open | **طلب إرجاع جديد**: اضغط «طلب إرجاع جديد». | **New return request**: Press New return request. |
| receipt | **سند الاستلام**: من «سند الاستلام» اختر الشحنة اللي فيها المشكلة. | **Receipt**: In Receipt, choose the delivery with the problem. |
| line | **المنتج والتشغيلة**: اختر «المنتج والتشغيلة» اللي بترجّعها. لو المختار صح اضغط التالي. | **Product and batch**: Choose the Product and batch you’re returning. If the one chosen is right, press Next. |
| qty | **الكمية**: اكتب «الكمية» اللي بترجّعها، واضغط التالي. | **Quantity**: Type the Quantity you’re returning, then press Next. |
| reason | **السبب**: اختر «السبب»: تالف أو صنف غلط أو قريب انتهاء. لو «تالف» صح اضغط التالي. | **Reason**: Choose the Reason: damaged, wrong item or near expiry. If Damaged is right, press Next. |
| compensation | **التعويض**: اختر «طريقة التعويض» اللي تبيها من المزوّد، واضغط التالي. | **Compensation**: Choose the Compensation you want from the provider, then press Next. |
| send | **أرسل الطلب**: اضغط «أرسل طلب الإرجاع». | **Send the request**: Press Send return request. |
| sent | **في المرتجعات**: هذا طلب الإرجاع الجديد في «المرتجعات». حالته تتغيّر أول ما يرد المزوّد. | **In Returns**: This is the new return request in Returns. Its status changes when the provider answers. |
| done | أرسلت طلب الإرجاع للمزوّد، والكمية طلعت من مخزون التشغيلة. تلقاه في «المرتجعات» لين يرد المزوّد ويوصلك التعويض. | You sent the return request to the provider, and the quantity left the batch’s stock. It stays in Returns until the provider answers and you get the compensation. |

## receiving.receive: استلم شحنة وسجّلها تشغيلات / Receive a delivery into batches

Roles: Purchasing, Stock, Admin · 11 steps · about 3 min · quick tour on /receiving, /receiving/:id · «وريني في النظام» on art-016, art-017, art-018, art-020

| step | AR | EN |
|---|---|---|
| summary | تطابق اللي وصل مع أمر الشراء، تسجّل رقم التشغيلة وتاريخ الانتهاء لكل منتج، وتأكد الاستلام. يدخل مخزون حقيقي على بيانات التجربة. | Match what arrived against the purchase order, record each product’s batch number and expiry, and confirm. Adds real stock on the demo data. |
| open | **اختر الشحنة**: اضغط على أول شحنة في «بانتظار الاستلام» عشان تفتح نموذج الاستلام. | **Pick the delivery**: Press the first delivery in Awaiting receipt to open the receiving form. |
| how | **طابق اللي وصل**: عبّينا النموذج من أمر الشراء. عدّل بس اللي يختلف عن الواقع، واضغط التالي. | **Match what arrived**: We filled the form from the purchase order. Change only what differs from what arrived, then press Next. |
| received | **الكمية المستلمة**: اكتب كم وصل فعلاً في «المستلم»، واضغط التالي. | **Quantity received**: Type how many actually arrived in Received, then press Next. |
| batch | **رقم التشغيلة**: تأكد من «رقم التشغيلة» المكتوب على الكرتون، واضغط التالي. | **Batch number**: Check the Batch number printed on the carton, then press Next. |
| expiry | **تاريخ الانتهاء**: تأكد من «تاريخ الانتهاء» للتشغيلة، واضغط التالي. | **Expiry date**: Check the batch’s Expiry date, then press Next. |
| condition | **حالة البضاعة**: لو فيه تالف أو صنف غلط غيّر «الحالة». لو كله «سليم» اضغط التالي. | **Condition**: If something is damaged or the wrong item, change the Condition. If it’s all Good, press Next. |
| receiver | **مين استلم ومتى**: تأكد من «استلمها» و«تاريخ الاستلام»، واضغط التالي. | **Who received it and when**: Check Received by and Received on, then press Next. |
| summary | **ملخص الاستلام**: هنا السليم والتالف والتشغيلات اللي بتنضاف وقيمة الاستلام. اضغط التالي. | **Receipt summary**: Here are the good and damaged units, the batches to add and the received value. Press Next. |
| confirm | **أكّد الاستلام**: اضغط «أكّد الاستلام» عشان تراجع الملخص. | **Confirm receipt**: Press Confirm receipt to check the summary. |
| confirmOk | **آخر تأكيد**: اضغط «أكّد الاستلام» في النافذة عشان تدخل التشغيلات للمخزون. | **Last check**: Press Confirm receipt in the dialog to add the batches to stock. |
| receipt | **سند الاستلام**: هذا سند الاستلام الجديد في «سندات الاستلام». منه تقدر ترجّع أصناف لو احتجت. | **The receipt**: This is the new receipt in Receipts. You can return items from it if you need to. |
| done | أكّدت الاستلام: انضافت تشغيلات جديدة لمخزون الفرع، وانعمل سند استلام، وأمر الشراء صار «مستلم». لو فيه تالف أو ناقص ينفتح طلب إرجاع. | You confirmed the receipt: new batches were added to the branch’s stock, a receipt was created and the purchase order is now Received. Anything damaged or short opens a return request. |

## marketplace.buy: اشترِ من السوق / Buy from the marketplace

Roles: Purchasing, Admin · 9 steps · about 3 min · quick tour on /marketplace, /marketplace/* · «وريني في النظام» on art-010, art-014

| step | AR | EN |
|---|---|---|
| summary | تدوّر على منتج، تضيفه للسلة، وتكمّل الطلب. السلة مشتركة لكل اللي يشترون في المنشأة. ينشئ أوامر شراء حقيقية على بيانات التجربة. | Find a product, add it to the cart and check out. The cart is shared by everyone who buys for your business. Creates real purchase orders on the demo data. |
| search | **دوّر على منتج**: اكتب اسم منتج أو رمزه في البحث، مثل «قفازات»، واضغط التالي. | **Find a product**: Type a product name or code in the search, such as “gloves”, then press Next. |
| add | **أضفه للسلة**: اضغط «أضف للسلة» على أول منتج. نضيف أرخص عرض بأقل كمية. | **Add it to the cart**: Press Add to cart on the first product. We add the cheapest offer at its minimum quantity. |
| cart | **افتح السلة**: اضغط «السلة» فوق. | **Open the cart**: Press Cart at the top. |
| split | **أمر لكل مزوّد**: السلة تتقسّم على المزوّدين، وكل مزوّد له أمر شراء. السلة مشتركة، فممكن تلقى منتجات أضافها زميلك. اضغط التالي. | **One order per provider**: The cart is split by provider, and each provider gets its own purchase order. The cart is shared, so you may see products a colleague added. Press Next. |
| checkout | **كمّل الطلب**: راجع الكميات واضغط «كمّل الطلب». | **Continue to checkout**: Check the quantities and press Continue to checkout. |
| delivery | **التوصيل**: تأكد من الفرع وتاريخ التوصيل في «التوصيل»، واضغط التالي. | **Delivery**: Check the branch and the delivery date in Delivery, then press Next. |
| payment | **طريقة الدفع**: اختر «طريقة الدفع»، واضغط التالي. | **Payment method**: Choose the Payment method, then press Next. |
| place | **أكّد الطلب**: اضغط «أكّد الطلب وأنشئ أوامر الشراء». | **Place the order**: Press Confirm and create purchase orders. |
| placed | **طلبك مسجّل**: هذي أوامر الشراء اللي انعملت، وحدة لكل مزوّد. تابعها من «تابع أوامر الشراء». | **Your order is in**: These are the purchase orders created, one per provider. Follow them from Track purchase orders. |
| done | أكّدت الطلب: انعمل أمر شراء لكل مزوّد في السلة. تلقاها في «أوامر الشراء»: اللي فوق حد الاعتماد تنتظر الاعتماد، والباقي يروح للمزوّدين على طول. | You placed the order: one purchase order was created for each provider in the cart. You’ll find them in Purchase orders: those over the approval limit wait for approval, the rest go straight to the providers. |

## listings.publish: اعرض منتج بالسوق / List a product on the market

Roles: Sales, Admin · 8 steps · about 3 min · quick tour on /listings · «وريني في النظام» on art-023, art-024

| step | AR | EN |
|---|---|---|
| summary | تختار منتج وتشغيلة، وتحدد الكمية والسعر وتنشره بالسوق. ينشر عرض حقيقي على بيانات التجربة. | Choose a product and batch, set the quantity and price, and publish it. Publishes a real listing on the demo data. |
| open | **ابدأ عرض جديد**: اضغط «اعرض منتج» عشان تفتح النموذج. | **Start a listing**: Press List a product to open the form. |
| product | **اختر المنتج**: من «المنتج» اختر منتج عندك منه كمية فاضية. | **Choose the product**: In Product, choose a product you have free stock of. |
| batch | **التشغيلة**: اخترنا لك «التشغيلة» اللي تنتهي أول. تقدر تغيّرها، واضغط التالي. | **Batch**: We picked the Batch that expires first. Change it if you like, then press Next. |
| qty | **الكمية المعروضة**: اكتب «الكمية المعروضة»، ما تزيد عن الفاضي من المخزون، وبعدها اضغط التالي. | **Quantity listed**: Type the Quantity listed, no more than your free stock, then press Next. |
| price | **السعر**: اكتب «سعر العلبة» داخل المدى اللي تحت الخانة، وبعدها اضغط التالي. | **Price**: Type the Price per box within the range shown under the field, then press Next. |
| terms | **أقل طلب والتوصيل**: حدد «أقل طلب» و«التوصيل»، واضغط التالي. | **Minimum order and delivery**: Set the Minimum order and Delivery, then press Next. |
| publish | **انشره**: راجع الملخص واضغط «اعرض بالسوق». | **Publish**: Check the summary and press List on the market. |
| result | **هذا عرضك**: عرضك الجديد أول القائمة في «نشطة». | **Your listing**: Your new listing is at the top of Active. |
| done | نشرت عرض جديد بالسوق، والمشترين يقدرون يطلبون منه الحين. الكمية المعروضة محجوزة للعرض من مخزونك، وأول ما يجيك طلب يطلع في «طلبات البيع». | You published a new listing and buyers can order from it now. The listed quantity is held from your stock, and the first order shows up in Sales orders. |

## listings.nearExpiryDeal: اعرض تشغيلة قربت تنتهي بسعر أقل / List a near-expiry batch as a deal

Roles: Sales, Admin · 7 steps · about 2 min · quick tour on /stock/near-expiry · «وريني في النظام» on art-013, art-029

| step | AR | EN |
|---|---|---|
| summary | من «قرب الانتهاء» تعرض تشغيلة بالسوق بسعر صفقة قبل ما تنتهي. ينشر عرض حقيقي على بيانات التجربة. | From Near expiry, list a batch on the market at a deal price before it expires. Publishes a real listing on the demo data. |
| pill | **صفِّ القائمة**: اضغط «قرب الانتهاء» عشان تشوف التشغيلات اللي ما انتهت بعد، أقربها انتهاء فوق. | **Filter the list**: Press Near expiry to see the batches not expired yet, soonest first. |
| menu | **اعرضها بالسوق**: اضغط ⋯ في سطر أول تشغيلة، واختر «اعرضها بالسوق». يفتح لك نموذج العرض بالتشغيلة نفسها. | **List on the market**: Press ⋯ on the first batch row and choose List on the market. It opens the listing form with this batch. |
| batch | **التشغيلة**: هذي «التشغيلة» اللي اخترتها، واضغط التالي. | **Batch**: This is the Batch you picked; press Next. |
| qty | **الكمية المعروضة**: اكتب «الكمية المعروضة»، وبعدها اضغط التالي. | **Quantity listed**: Type the Quantity listed, then press Next. |
| price | **سعر الصفقة**: اكتب «سعر العلبة». المدى تحت الخانة يراعي إنها قربت تنتهي. بعدها اضغط التالي. | **Deal price**: Type the Price per box. The range under the field allows for the near expiry. Then press Next. |
| publish | **انشرها**: اضغط «اعرض بالسوق». | **Publish**: Press List on the market. |
| result | **هذا عرضك**: عرضك الجديد أول القائمة في «نشطة». | **Your listing**: Your new listing is at the top of Active. |
| done | نشرت التشغيلة بالسوق قبل ما تنتهي، والمشترين يشوفونها كصفقة قرب انتهاء. كذا تقلّل الخسارة بدل ما تتلفها. | You listed the batch before it expires, and buyers see it as a near-expiry deal. This cuts the loss instead of writing it off. |

## listings.manage: عدّل عرض أو أوقفه / Edit or pause a listing

Roles: Sales, Admin · 10 steps · about 3 min · quick tour on /listings/:id · «وريني في النظام» on art-025

| step | AR | EN |
|---|---|---|
| summary | تغيّر كمية وسعر عرض نشط، وتوقفه مؤقتاً وترجّعه. يغيّر العرض فعلياً على بيانات التجربة. | Change an active listing’s quantity and price, pause it and resume it. Changes the listing for real on the demo data. |
| row | **افتح العرض**: اضغط أول عرض في «نشطة» عشان تفتح تفاصيله. | **Open the listing**: Press the first listing in Active to open it. |
| edit | **عدّل العرض**: اضغط «عدّل العرض». | **Edit listing**: Press Edit listing. |
| qty | **الكمية**: غيّر «الكمية المعروضة» إذا تبي، وبعدها اضغط التالي. | **Quantity**: Change the Quantity listed if you like, then press Next. |
| price | **السعر**: غيّر «سعر العلبة» إذا تبي، وبعدها اضغط التالي. | **Price**: Change the Price per box if you like, then press Next. |
| save | **احفظ**: اضغط «احفظ التعديل». | **Save**: Press Save changes. |
| pause | **أوقفه مؤقتاً**: إذا تبي توقف البيع شوي، اضغط «أوقف العرض». | **Pause it**: To stop selling for a while, press Pause listing. |
| confirm | **أكّد الإيقاف**: شوف الباقي والطلبات المفتوحة، واضغط «أوقف العرض». | **Confirm the pause**: Check what is left and any open orders, then press Pause listing. |
| paused | **العرض الموقوف**: وقّفنا العرض ونقلناه لـ«موقوفة ومسودات». اضغطه عشان تفتحه. | **The paused listing**: The listing is paused and moved to Paused & drafts. Press it to open it. |
| resume | **رجّعه**: اضغط «رجّع العرض» عشان يرجع للسوق. | **Resume it**: Press Resume listing to put it back on the market. |
| result | **العرض رجع**: العرض نشط مرة ثانية. هنا الكمية المعروضة والمباع منها. | **Back on the market**: The listing is active again. Here is the quantity listed and how much sold. |
| done | عدّلت العرض ووقفته ورجّعته للسوق. المشترين يشوفون الكمية والسعر الجديدة، والطلبات المفتوحة ما تأثرت. | You edited the listing, paused it and put it back on the market. Buyers see the new quantity and price; open orders are not affected. |

## sales-orders.accept: اقبل طلب بيع / Accept a sales order

Roles: Sales, Accountant, Admin · 4 steps · about 2 min · quick tour on /sales-orders, /sales-orders/:id · «وريني في النظام» on art-026, art-035

| step | AR | EN |
|---|---|---|
| summary | تفتح طلب جديد، تشوف التشغيلات اللي بينصرف منها (اللي تنتهي أول تطلع أول)، وتقبله. يقبل طلب حقيقي على بيانات التجربة. | Open a new order, see which batches it will take (first to expire goes first), and accept it. Accepts a real order on the demo data. |
| open | **افتح الطلب**: اضغط أول طلب في «جديدة» عشان تفتحه. | **Open the order**: Press the first order in New to open it. |
| items | **المنتجات والتشغيلات**: في «المنتجات والتشغيلات» تشوف من أي تشغيلة بنصرف: اللي تنتهي أول تطلع أول. اضغط التالي. | **Products and batches**: Products and batches shows which batch each item comes from: first to expire goes first. Press Next. |
| accept | **اقبل الطلب**: اضغط «اقبل الطلب». نحجز الكميات من التشغيلات ونبلّغ المشتري. | **Accept order**: Press Accept order. We reserve the quantities and tell the buyer. |
| result | **قيد التنفيذ**: طلبك الحين في «قيد التنفيذ»، وتجهّزه وتشحنه من هنا. | **In progress**: Your order is now In progress; prepare and ship it from here. |
| done | قبلت الطلب، وانحجزت الكميات من التشغيلات اللي تنتهي أول. وصل المشتري إشعار بالقبول وموعد التوصيل، والطلب الحين في «قيد التنفيذ». | You accepted the order and its quantities are reserved from the batches that expire first. The buyer was told it was accepted and when it arrives; the order is now In progress. |

## sales-orders.ship: جهّز طلب واشحنه / Prepare and ship an order

Roles: Sales, Accountant, Admin · 9 steps · about 3 min · quick tour on /sales-orders/in-progress · «وريني في النظام» on art-028

| step | AR | EN |
|---|---|---|
| summary | تعلّم طلب مقبول إنه جاهز، وتعبّي بيانات الشحنة وترسل رقمها للمشتري. يشحن طلب حقيقي على بيانات التجربة. | Mark an accepted order ready, fill in the shipment and send its number to the buyer. Ships a real order on the demo data. |
| open | **افتح طلب مقبول**: اضغط أول طلب «مقبول» أو «قيد التجهيز» عشان تفتحه. | **Open an accepted order**: Press the first Accepted or Preparing order to open it. |
| ready | **جاهز للشحن**: إذا خلّصت تجهيزه، اضغط «جاهز للشحن». | **Ready to ship**: When it is packed, press Ready to ship. |
| ship | **اشحن الطلب**: اضغط «اشحن الطلب» عشان تفتح بيانات الشحنة. | **Ship order**: Press Ship order to fill in the shipment. |
| number | **رقم الشحنة**: تأكد من «رقم الشحنة» أو اكتبه، وبعدها اضغط التالي. | **Shipment number**: Check or type the Shipment number, then press Next. |
| method | **طريقة الشحن**: اختر «طريقة الشحن»: مندوبك، أو شركة شحن، أو يستلمه المشتري. اضغط التالي. | **Shipping method**: Choose the Shipping method: your own driver, a courier, or the buyer collects. Press Next. |
| dates | **المواعيد**: تأكد من «تاريخ الشحن» وموعد «يوصل»، واضغط التالي. | **Dates**: Check the Ship date and when it Arrives, then press Next. |
| channels | **وين نرسل الرقم**: اختر «وين نرسل رقم الشحنة» للمشتري: واتساب أو SMS أو إيميل أو مطبوع. اضغط التالي. | **Where to send the number**: Choose where to send the shipment number to the buyer: WhatsApp, SMS, email or printed. Press Next. |
| confirm | **أكّد الشحن**: اضغط «أكّد الشحن». | **Confirm shipment**: Press Confirm shipment. |
| result | **في الطريق**: الطلب في «قيد التنفيذ» وحالته «في الطريق». | **On the way**: The order is In progress with the status On the way. |
| done | شحنت الطلب: نقص المخزون من التشغيلات المحجوزة، ووصل المشتري رقم الشحنة على القنوات اللي اخترتها. الطلب الحين «في الطريق» لين تعلّمه إنه انسلّم. | You shipped the order: stock left the reserved batches, and the buyer got the shipment number on the channels you chose. The order is On the way until you mark it delivered. |

## sales-orders.decline: ارفض طلب بيع / Decline a sales order

Roles: Sales, Accountant, Admin · 6 steps · about 2 min · quick tour on /sales-orders/completed · «وريني في النظام» on art-027

| step | AR | EN |
|---|---|---|
| summary | تفتح طلب جديد وترفضه مع السبب. ما فيه رد داخل النظام؛ «راسل المشتري» يفتح واتساب برا النظام. يرفض طلب حقيقي على بيانات التجربة. | Open a new order and decline it with a reason. There is no in-app reply; Message buyer opens WhatsApp outside the app. Declines a real order on the demo data. |
| open | **افتح الطلب**: اضغط أول طلب في «جديدة» عشان تفتحه. | **Open the order**: Press the first order in New to open it. |
| message (optional) | **تبي تكلم المشتري؟**: قبل ترفض، تقدر تضغط «راسل المشتري». يفتح واتساب برا النظام. اضغط التالي. | **Talk to the buyer?**: Before declining you can press Message buyer. It opens WhatsApp outside the app. Press Next. |
| decline | **ارفض الطلب**: اضغط «ارفض الطلب». | **Decline order**: Press Decline order. |
| reason | **سبب الرفض**: اختر «سبب الرفض» عشان يعرف المشتري ليش، واضغط التالي. | **Reason**: Choose a Reason so the buyer knows why, then press Next. |
| confirm | **أكّد الرفض**: اضغط «ارفض الطلب». | **Confirm**: Press Decline order. |
| result | **في المكتملة**: الطلب المرفوض تلقاه في «مكتملة». | **In Completed**: You will find the declined order in Completed. |
| done | رفضت الطلب، ووصل المشتري إشعار بالسبب. ما انحجز شي من مخزونك، والكمية باقية معروضة. تلقى الطلب في «مكتملة» وحالته «مرفوض». | You declined the order and the buyer was told why. Nothing was reserved from your stock and the quantity stays listed. You will find the order in Completed as Declined. |

## invoices.record: سجّل دفعة وصلتك / Record a payment you received

Roles: Accountant, Admin · 7 steps · about 2 min · quick tour on /invoices, /invoices/:id · «وريني في النظام» on art-045, art-043, art-042

| step | AR | EN |
|---|---|---|
| summary | تفتح فاتورة مبيعات غير مسددة وتسجّل الدفعة اللي وصلتك. تسجّل دفعة حقيقية على بيانات التجربة. | Open an unpaid sales invoice and record the payment you got. This records a real payment on the demo data. |
| open | **افتح فاتورة**: اضغط فاتورة مبيعات ما انسدّت عشان تفتحها. | **Open an invoice**: Press an unpaid sales invoice to open it. |
| record | **سجّل الدفعة**: اضغط «سجّل دفعة» عشان تفتح نموذج الدفعة. | **Record the payment**: Press Record payment to open the form. |
| amount | **المبلغ**: عبّينا «المبلغ اللي وصلك» بالمتبقي. غيّره لو الدفعة جزئية، واضغط التالي. | **Amount**: Amount received is filled with the balance. Change it for a part payment, then press Next. |
| method | **طريقة الدفع**: اختر «طريقة الدفع»، أو خلّها واضغط التالي. | **Payment method**: Pick the Payment method, or keep it and press Next. |
| date | **تاريخ الدفعة**: تأكد من «تاريخ الدفعة» واضغط التالي. | **Payment date**: Check the Payment date and press Next. |
| submit | **احفظ الدفعة**: اضغط «سجّل الدفعة». | **Save the payment**: Press Record payment. |
| result | **حالة الدفع**: هنا «حالة الدفع»: المدفوع زاد والمتبقي نزل. | **Payment status**: This is Payment status: paid went up and the balance went down. |
| done | سجّلت الدفعة على الفاتورة، ونزل «المتبقي» في «حالة الدفع». لو سددها كاملة تصير حالتها «انسدّت». | The payment is on the invoice and the balance in Payment status went down. Paid in full, it shows Paid. |

## invoices.pay: سدّد فاتورة مشتريات / Pay a purchase invoice

Roles: Accountant, Admin · 6 steps · about 2 min · quick tour on /invoices/purchases · «وريني في النظام» on art-046

| step | AR | EN |
|---|---|---|
| summary | تفتح فاتورة مزوّد غير مسددة وتسددها بتحويل أو مدى. تسجّل سداد حقيقي على بيانات التجربة. | Open an unpaid provider invoice and pay it by bank transfer or mada. This records a real payment on the demo data. |
| open | **افتح فاتورة**: اضغط فاتورة مشتريات ما انسدّت عشان تفتحها. | **Open an invoice**: Press an unpaid purchase invoice to open it. |
| pay | **سدّد الفاتورة**: اضغط «سدّد الفاتورة». | **Pay the invoice**: Press Pay invoice. |
| method | **طريقة الدفع**: اختر تحويل بنكي أو مدى، واضغط التالي. | **Payment method**: Pick bank transfer or mada, then press Next. |
| amount | **المبلغ**: عبّينا «المبلغ» بالمتبقي. غيّره لو تبي تسدد جزء، واضغط التالي. | **Amount**: Amount is filled with the balance. Change it to pay part, then press Next. |
| submit | **أكّد السداد**: اضغط زر «سدّد» تحت عشان تسدد المبلغ. | **Confirm**: Press the Pay button below. |
| result | **حالة الدفع**: هنا «حالة الدفع» بعد السداد. | **Payment status**: This is Payment status after the payment. |
| done | سدّدت فاتورة المزوّد. «حالة الدفع» تبيّن المبلغ اللي حوّلته، والتحويل البنكي يظهر «قيد التحويل» لين يتأكد. | You paid the provider invoice. Payment status shows what you sent; a bank transfer shows Transfer in progress until it’s confirmed. |

## invoices.send: أرسل فاتورة للمشتري / Send an invoice to the buyer

Roles: Accountant, Admin · 6 steps · about 2 min · «وريني في النظام» on art-047, art-044

| step | AR | EN |
|---|---|---|
| summary | ترسل فاتورة مبيعات بالواتساب أو SMS أو الإيميل، أو تطبعها. ترسل فاتورة حقيقية على بيانات التجربة. | Send a sales invoice by WhatsApp, SMS or email, or print it. This sends a real invoice on the demo data. |
| open | **افتح فاتورة**: اضغط فاتورة مبيعات عشان تفتحها. | **Open an invoice**: Press a sales invoice to open it. |
| send | **أرسل الفاتورة**: اضغط «أرسل الفاتورة». | **Send the invoice**: Press Send invoice. |
| channels | **وين ترسلها**: من «وين ترسلها؟» اختر واتساب أو SMS أو الإيميل أو نسخة مطبوعة، واضغط التالي. | **Where to send it**: Under Where to send it? pick WhatsApp, SMS, email or a printed copy, then press Next. |
| message | **رسالة مع الفاتورة**: عدّل الرسالة لو تبي، واضغط التالي. | **Message**: Edit the message if you like, then press Next. |
| submit | **أرسلها**: اضغط «أرسل الفاتورة» اللي تحت. | **Send it**: Press Send invoice below. |
| result | **وين انرسلت**: هنا «وين انرسلت»: كل قناة ووقت الإرسال. | **Where it was sent**: This is Where it was sent: each channel and when. |
| done | أرسلت الفاتورة للمشتري على القنوات اللي اخترتها، وتشوفها في «وين انرسلت». | The invoice went to the buyer on the channels you picked; see it under Where it was sent. |

## reports.batch: تقرير الربح حسب التشغيلة / Profit by batch report

Roles: Accountant, Admin · 8 steps · about 2 min · quick tour on /reports, /reports/*

| step | AR | EN |
|---|---|---|
| summary | تعرض الربح والخسارة حسب التشغيلة، تفلتره بالفترة، وتصدّره PDF أو Excel. ما يغيّر شي في البيانات. | Show profit and loss by batch, filter it by period and export it as PDF or Excel. Nothing changes. |
| view | **اعرض حسب التشغيلة**: من «العرض» اختر «حسب التشغيلة». في الشاشات الصغيرة تلقاه داخل «الفلاتر». | **View by batch**: Under View pick By batch. On smaller screens it’s inside Filters. |
| period | **اختر الفترة**: من «الفترة» اختر «آخر 3 أشهر». | **Pick the period**: Under Period pick Last 3 months. |
| table | **ربح كل تشغيلة**: هنا كل تشغيلة بمبيعاتها وتكلفتها وربحها. اضغط التالي. | **Profit per batch**: Each batch with its sales, cost and profit. Press Next. |
| export | **صدّر التقرير**: اضغط «صدّر التقرير». | **Export the report**: Press Export report. |
| report | **التقرير**: اخترنا لك «الربح والخسارة حسب التشغيلة». اضغط التالي. | **Report**: Profit & loss by batch is already picked. Press Next. |
| format | **نوع الملف**: اختر «ملف PDF رسمي» أو «ملف Excel»، واضغط التالي. | **File type**: Pick Formal PDF or Excel file, then press Next. |
| download | **صدّر**: اضغط «صدّر». الـ Excel ينزل عندك، والـ PDF ينفتح في تبويب جديد. | **Export**: Press Export. Excel downloads; the PDF opens in a new tab. |
| result | **تقريرك جاهز**: الجدول هذا هو اللي صدّرته. تقدر تغيّر الفلاتر وتصدّر مرة ثانية. | **Your report is ready**: This table is what you exported. Change the filters and export again any time. |
| done | صدّرت تقرير الربح والخسارة حسب التشغيلة لآخر 3 أشهر. الملف نزل عندك (Excel) أو انفتح في تبويب جديد (PDF)، والبيانات ما تغيّرت. | You exported profit and loss by batch for the last 3 months: the Excel file downloaded or the PDF opened in a new tab. The data didn’t change. |

## providers.invite: ادعُ مزوّد لنبضي / Invite a provider to Nabdi

Roles: Purchasing, Sales, Accountant, Admin · 7 steps · about 2 min · quick tour on /providers, /providers/buyers, /providers/directory

| step | AR | EN |
|---|---|---|
| summary | ترسل دعوة لمنشأة مو على نبضي عشان تنضم وتقدر تشتري منها. يرسل دعوة حقيقية على بيانات التجربة. | Send an invite to a business that isn’t on Nabdi yet so it can join and you can buy from it. Sends a real invite on the demo data. |
| open | **ادعُ مزوّد**: اضغط «ادعُ مزوّد». | **Invite a provider**: Press Invite a provider. |
| name | **اسم المنشأة**: اكتب «اسم المنشأة»، واضغط التالي. | **Business name**: Type the Business name, then press Next. |
| mobile | **جوال المسؤول**: اكتب «جوال المسؤول» مثل 0559876543، واضغط التالي. | **Contact’s mobile**: Type the Contact’s mobile, such as 0559876543, then press Next. |
| email | **الإيميل**: اكتب «الإيميل»، واضغط التالي. | **Email**: Type the Email, then press Next. |
| channels | **وين نرسل الدعوة؟**: اختر وين توصل الدعوة، وتقدر تكتب رسالة معها. اضغط التالي. | **Where to send it**: Choose where the invite goes, and add a message if you like. Press Next. |
| send | **أرسل الدعوة**: اضغط «أرسل الدعوة». | **Send the invite**: Press Send invite. |
| sent | **دليل نبضي**: أول ما ينضم المزوّد تلقاه هنا في «دليل نبضي». | **Nabdi directory**: Once the provider joins, you’ll find it here in Nabdi directory. |
| done | أرسلت الدعوة بالقنوات اللي اخترتها. أول ما ينضم المزوّد يطلع في «دليل نبضي» وتقدر ترسل له طلبات تسعير. | You sent the invite through the channels you chose. Once the provider joins, it shows in Nabdi directory and you can send it RFQs. |

## providers.rate: قيّم مزوّد بعد التوصيل / Rate a provider after delivery

Roles: Purchasing, Sales, Accountant, Admin · 6 steps · about 2 min · quick tour on /providers/:id · «وريني في النظام» on art-015

| step | AR | EN |
|---|---|---|
| summary | تفتح مزوّد استلمت منه طلب، وتقيّمه على الموعد والجودة والأسعار وسرعة الرد. يحفظ تقييم حقيقي على بيانات التجربة. | Open a provider you received an order from and rate it on timing, quality, prices and response. Saves a real rating on the demo data. |
| history | **سجل التعامل**: هذا «سجل التعامل» مع المزوّد: أوامر الشراء من الأحدث، مع الفاتورة وتقييمك لكل أمر. اضغط التالي. | **Dealings history**: This is your Dealings history with the provider: purchase orders, newest first, with the invoice and your rating for each. Press Next. |
| rateNow | **قيّمه**: في «سجل التعامل» اضغط «قيّمه الحين» جنب طلب وصلك. | **Rate it**: In Dealings history, press Rate it now next to an order you received. |
| stars | **النجوم**: اختر من 1 إلى 5 نجوم لكل بند، واضغط التالي. | **Stars**: Choose 1 to 5 stars for each item, then press Next. |
| note | **ملاحظتك**: تقدر تكتب ملاحظة، وتختار إذا يطلع تقييمك باسم منشأتك. اضغط التالي. | **Your note**: Add a note if you like, and choose whether your rating shows under your business name. Press Next. |
| send | **أرسل التقييم**: اضغط «أرسل التقييم». | **Send the rating**: Press Send rating. |
| rated | **تقييمك**: في «سجل التعامل» يطلع تقييمك في عمود «تقييمك» بدال «قيّمه الحين». | **Your rating**: In Dealings history your rating now shows under Your rating instead of Rate it now. |
| done | حفظنا تقييمك على أمر الشراء، وتحدّث متوسط تقييم المزوّد. لو خليته باسم منشأتك يشوفه المشترين الثانيين. | We saved your rating on the purchase order and updated the provider’s average rating. If you showed it under your business name, other buyers can see it. |

## settings.invite: ادعُ مستخدم وحدد دوره / Invite a user and give them a role

Roles: Admin · 9 steps · about 3 min · quick tour on /settings/users · «وريني في النظام» on art-002, art-003

| step | AR | EN |
|---|---|---|
| summary | تدعو موظف جديد وتختار فرعه ودوره، وتوصله الدعوة. يرسل دعوة حقيقية على بيانات التجربة. | Invite a new team member, pick their branch and role, and send the invite. This sends a real invite on the demo data. |
| open | **ادعُ مستخدم**: اضغط «ادعُ مستخدم». | **Invite a user**: Press Invite a user. |
| name | **الاسم**: اكتب «الاسم»، واضغط التالي. | **Name**: Type the Full name, then press Next. |
| mobile | **الجوال**: اكتب رقم «الجوال» اللي يبدأ بـ 5، واضغط التالي. | **Mobile**: Type the Mobile number starting with 5, then press Next. |
| email | **الإيميل**: اكتب «الإيميل»، واضغط التالي. | **Email**: Type the Email, then press Next. |
| branch | **الفرع**: من «الفرع» اختر فرعه. | **Branch**: Pick their Branch. |
| role | **الدور**: من «الدور» اختر دوره. الدور يحدد الأقسام اللي يشوفها. | **Role**: Pick their Role. The role decides which sections they see. |
| channels | **وين نرسل الدعوة**: اختر من «وين نرسل الدعوة؟»، واضغط التالي. | **Where to send the invite**: Choose under Where should we send the invite?, then press Next. |
| send | **أرسل الدعوة**: اضغط «أرسل الدعوة». | **Send the invite**: Press Send invite. |
| result | **المستخدمون**: هنا «المستخدمون». الجديد في آخر صفحة بحالة «الدعوة معلّقة». | **Users**: This is Users. The new one is on the last page as Invite pending. |
| done | أرسلت الدعوة، والمستخدم الجديد في «المستخدمون» بحالة «الدعوة معلّقة» لين يفتحها. دوره يحدد وش يشوف في النظام. | The invite went out; the new user is in Users as Invite pending until they open it. Their role decides what they see. |

## settings.thresholds: اضبط حدود الموافقة والمساعد / Set the approval and assistant limits

Roles: Admin · 7 steps · about 2 min · quick tour on /settings/assistant, /settings, /settings/* · «وريني في النظام» on art-040

| step | AR | EN |
|---|---|---|
| summary | تغيّر حدود المساعد الذكي وحد الاعتماد التلقائي لأوامر الشراء. يحفظ تغييرات حقيقية على بيانات التجربة. | Change the smart assistant’s limits and the auto-approve limit for purchase orders. This saves real changes on the demo data. |
| nav | **حدود المساعد**: اضغط «حدود المساعد الذكي». | **Assistant thresholds**: Press Assistant thresholds. |
| stock | **المخزون**: هنا أيام التغطية ومدة التوريد ومخزون الأمان. غيّر اللي تبي، واضغط التالي. | **Stock**: Days of cover, lead time and safety stock. Change what you need, then press Next. |
| expiry | **الانتهاء والأسعار**: هنا نافذة قرب الانتهاء وأقل هامش وأكبر خصم. غيّر اللي تبي، واضغط التالي. | **Expiry and prices**: Near-expiry window, minimum margin and maximum discount. Change what you need, then press Next. |
| auto | **الاعتماد التلقائي**: اكتب المبلغ في «اعتمد أوامر الشراء تلقائيًا تحت». أي أمر أقل منه ما يحتاج موافقة. اضغط التالي. | **Auto-approve**: Type the amount in Auto-approve purchase orders under. Orders below it skip approval. Press Next. |
| switches | **خيارات المساعد**: شغّل أو طفّ المسودات وتنبيه قرب الانتهاء، واضغط التالي. | **Assistant options**: Turn draft listings and the near-expiry alert on or off, then press Next. |
| save | **احفظ**: اضغط «احفظ التغييرات». | **Save**: Press Save changes. |
| result | **انحفظت**: هذي حدودك الجديدة. ترجع تغيّرها من هنا وقت ما تبي. | **Saved**: These are your new limits. Come back here to change them any time. |
| done | حفظت الحدود الجديدة. حد «اعتمد أوامر الشراء تلقائيًا تحت» يطبق على الأوامر الجاية، والمساعد يستخدم أرقامك من تشغيله الجاي. | Your new limits are saved. Auto-approve purchase orders under applies to new orders, and the assistant uses your numbers from its next run. |

## notifications.read: اقرأ إشعاراتك / Read your notifications

Roles: Admin, Purchasing, Stock, Sales, Accountant · 4 steps · about 1 min · quick tour on /notifications, /notifications/*

| step | AR | EN |
|---|---|---|
| summary | تشوف إشعاراتك، تعلّمها كمقروءة، وتفلترها بالنوع. يغيّر حالة القراءة عندك بس. | See your notifications, mark them as read and filter them by type. Only your read state changes. |
| list | **إشعاراتك**: هنا إشعاراتك، والجديد عليه «جديد». اضغط التالي. | **Your notifications**: New ones carry New. Press Next. |
| markAll (optional) | **علّمها مقروءة**: اضغط «علّم الكل كمقروء». | **Mark them read**: Press Mark all as read. |
| tabs | **فلتر بالنوع**: اضغط نوع، مثلًا «الطلبات». | **Filter by type**: Press a type, for example Orders. |
| result | **إشعارات النوع**: هذي إشعارات النوع اللي اخترته بس. «الكل» يرجعك لكل شي. | **One type**: Only that type shows now. All brings everything back. |
| done | علّمت إشعاراتك كمقروءة وفلترتها بالنوع. العدّاد في القائمة الجانبية نزل. | You marked your notifications as read and filtered them by type. The count in the sidebar went down. |

## notifications.prefs: اضبط إعدادات الإشعارات / Set your notification settings

Roles: Admin · 5 steps · about 1 min

| step | AR | EN |
|---|---|---|
| summary | تختار وين توصلك الإشعارات وملخص الإيميل. يحفظ إعدادات حقيقية على بيانات التجربة. | Choose where notifications reach you and the email summary. This saves real settings on the demo data. |
| open | **افتح الإعدادات**: اضغط «إعدادات الإشعارات» (في الشاشة الصغيرة: «عدّل إعدادات الإشعارات»). | **Open the settings**: Press Notification settings (on a smaller screen: Edit notification settings). |
| channels | **وين يوصلك**: من «وين يوصلك» اختر القنوات، واضغط التالي. | **Where to send them**: Under Where to send them pick the channels, then press Next. |
| summary | **ملخص الإيميل**: اختر «ملخص الإيميل» يومي أو فوري، واضغط التالي. | **Email summary**: Pick a daily or instant Email summary, then press Next. |
| save | **احفظ**: اضغط «احفظ». | **Save**: Press Save. |
| result | **قنواتك**: هنا «توصلك الإشعارات على» بعد الحفظ. | **Your channels**: This is Where notifications reach you after saving. |
| done | حفظت إعدادات الإشعارات، وتشوفها في «توصلك الإشعارات على». | Your notification settings are saved; see them under Where notifications reach you. |

## help.support: دوّر في المساعدة وكلّم الدعم / Search Help and contact support

Roles: Admin, Purchasing, Stock, Sales, Accountant · 8 steps · about 2 min · quick tour on /help

| step | AR | EN |
|---|---|---|
| summary | تدوّر على جواب في المساعدة، ولو ما لقيته تفتح تذكرة دعم. يرسل تذكرة حقيقية على بيانات التجربة. | Search Help for an answer; if you don’t find one, open a support ticket. This sends a real ticket on the demo data. |
| search | **دوّر**: اكتب كلمة، مثلًا «فاتورة»، واضغط Enter. | **Search**: Type a word, for example invoice, and press Enter. |
| results | **النتائج**: هنا اللي لقيناه لكلمتك. إذا ما لقيت جوابك، افتح تذكرة. اضغط التالي. | **Results**: This is what we found for your word. If it doesn’t answer you, open a ticket. Press Next. |
| ticket | **افتح تذكرة**: ما لقيت جوابك؟ اضغط «افتح تذكرة». | **Open a ticket**: No answer? Press Open a ticket. |
| topic | **الموضوع**: من «الموضوع» اختر وش يخص سؤالك. | **Topic**: Pick the Topic your question is about. |
| problem | **وش المشكلة**: اكتب في «وش المشكلة؟» 10 أحرف أو أكثر، واضغط التالي. | **The problem**: Describe it under What’s the problem? (10 characters or more), then press Next. |
| channels | **كيف نرد عليك**: اختر من «كيف نرد عليك؟»، واضغط التالي. | **How we reply**: Choose under How should we reply?, then press Next. |
| send | **أرسل التذكرة**: اضغط «أرسل التذكرة». | **Send the ticket**: Press Send ticket. |
| result | **تذاكري**: هنا «تذاكري»، وتذكرتك الجديدة فوق. | **My tickets**: This is My tickets; your new ticket is at the top. |
| done | أرسلت تذكرة دعم، وتلقاها في «تذاكري». نرد عليك على القنوات اللي اخترتها. | Your support ticket is sent and listed under My tickets. We reply on the channels you picked. |
