// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Other businesses on Nabdi Supply (suppliers, buyers, directory).
// Names that match a well-known real Saudi company are replaced by fictional ones (DATA_MODEL §3.17, mapping in §6).
// Every CR / VAT / phone / email is a placeholder: crNo(n) / vatNo(n) / phone() / *.example.
import { t, vatNo, crNo, phone } from '../lib.mjs'

const RIYADH = t('Riyadh', 'الرياض')
const crit = (onTime, quality, prices, response) => ({ onTime, quality, prices, response })
const contact = (en, ar, titleEn, titleAr, tel, email, whatsapp = tel) => ({ name: t(en, ar), title: t(titleEn, titleAr), phone: tel, email, whatsapp })
const ids = (n) => ({ cr: crNo(n), vatNo: vatNo(n) })

// frame: Providers › I buy from 144:7846 / 140:59 · Al Waha 144:14407
export const suppliers = [
  {
    id: 'prv-al-waha', name: t('Al Waha Supplies Co.', 'شركة الواحة للمستلزمات'), type: t('Medical supplies', 'مستلزمات طبية'), city: RIYADH,
    warehouses: 3, relations: ['supplier'], status: 'preferred', verified: true, rating: 4.7, ratingsCount: 41, onTimePct: 93, ordersFulfilled: 84,
    payDays: 30, deliveryDays: 1, coversMyProducts: 22, ...ids(2), cityAverageRating: 4.3,
    // §3.14: the Providers contact wins; PO-125's Khalid Al Shehri is kept as the order contact
    contact: contact('Fahad Al Shammari', 'فهد الشمري', 'Sales lead', 'مسؤول المبيعات', phone(5, 1201), 'sales@alwaha-supplies.example'),
    orderContact: contact('Khalid Al Shehri', 'خالد الشهري', 'Order desk', 'مكتب الطلبات', phone(5, 1202), 'orders@alwaha-supplies.example'),
    criteria: crit(4.8, 4.7, 4.4, 4.9),
  },
  {
    id: 'prv-gulf', name: t('Gulf Medical Depot', 'مستودع الخليج الطبي'), type: t('Medical depot', 'مستودع طبي'), city: t('Jeddah', 'جدة'),
    relations: ['supplier'], status: 'preferred', verified: true, rating: 4.6, ratingsCount: 126, onTimePct: 94, ordersFulfilled: 126,
    payDays: 30, deliveryDays: 2, coversMyProducts: 31, ...ids(3),
    contact: contact('Sultan Al Harthi', 'سلطان الحارثي', 'Account manager', 'مدير الحسابات', phone(0, 1301), 'orders@gulf-medical-depot.example'),
    criteria: crit(4.7, 4.6, 4.8, 4.5),
  },
  {
    id: 'prv-nova', name: t('Nova Medical Co.', 'شركة نوفا الطبية'), type: t('Devices and consumables', 'أجهزة ومستهلكات'), city: t('Dammam', 'الدمام'),
    relations: ['supplier'], status: 'active', verified: true, rating: 4.3, ratingsCount: 38, onTimePct: 88, ordersFulfilled: 64,
    payDays: 30, deliveryDays: 3, coversMyProducts: 14, ...ids(4),
    contact: contact('Ali Al Qarni', 'علي القرني', 'Sales', 'المبيعات', phone(4, 1401), 'sales@nova-medical.example'),
    criteria: crit(4.2, 4.4, 4.3, 4.1),
  },
  {
    id: 'prv-al-riaya-trading', name: t('Al Riaya Medical Trading Est.', 'مؤسسة الرعاية الطبية التجارية'), type: t('Distributor', 'موزّع'), city: RIYADH,
    relations: ['supplier'], status: 'under-watch', verified: true, rating: 3.9, ratingsCount: 22, onTimePct: 71, ordersFulfilled: 40,
    payDays: 30, deliveryDays: 3, coversMyProducts: 9, ...ids(5),
    contact: contact('Nasser Al Otaibi', 'ناصر العتيبي', 'Owner', 'المالك', phone(6, 1501), 'info@alriaya-trading.example'),
    criteria: crit(3.4, 4.1, 4.0, 3.8),
  },
]

// Five more suppliers so "I buy from" has 12 providers (generated filler, generic names).
export const moreSuppliers = [
  ['prv-al-rawabi', 'Al Rawabi Medical Supplies', 'الروابي للمستلزمات الطبية', 'Medical supplies', 'مستلزمات طبية', RIYADH, 4.2, 18, 89],
  ['prv-al-manar', 'Al Manar Medical Depot', 'مستودع المنار الطبي', 'Medical depot', 'مستودع طبي', t('Jeddah', 'جدة'), 4.4, 27, 92],
  ['prv-al-safwa', 'Al Safwa Trading Est.', 'مؤسسة الصفوة التجارية', 'Distributor', 'موزّع', t('Dammam', 'الدمام'), 4.0, 15, 86],
  ['prv-al-noor-central', 'Al Noor Central Pharmacy', 'صيدلية النور المركزية', 'Pharmacy', 'صيدلية', RIYADH, 4.3, 31, 90], // frame: Dashboard 27:18500
  ['prv-al-reef', 'Al Reef Medical Consumables', 'الريف للمستهلكات الطبية', 'Consumables', 'مستهلكات', t('Al Qassim', 'القصيم'), 4.1, 12, 84],
].map(([id, en, ar, typeEn, typeAr, city, rating, ratingsCount, onTimePct], i) => ({
  id, name: t(en, ar), type: t(typeEn, typeAr), city, relations: ['supplier'], status: 'active', verified: true,
  rating, ratingsCount, onTimePct, ordersFulfilled: ratingsCount * 2, payDays: 30, deliveryDays: 2 + (i % 3), coversMyProducts: 6 + i * 2,
  ...ids(6 + i), contact: contact('Sales desk', 'مكتب المبيعات', 'Sales', 'المبيعات', phone(5, 1601 + i), `sales@${id.slice(4)}.example`),
  criteria: crit(rating, rating, rating - 0.2, rating + 0.1),
}))

// frame: Providers › Buy from me 144:9457 / 140:1364 · INV-0318 123:15972
export const buyers = [
  {
    id: 'prv-al-shifa', name: t('Al Shifa Medical Complex', 'مجمع الشفاء الطبي'), type: t('Medical complex', 'مجمع طبي'), city: RIYADH, area: t('Al Malaz', 'الملز'),
    relations: ['buyer', 'supplier'], status: 'regular', verified: true, rating: 4.5, ratingsCount: 57, onTimePct: 90, ordersFulfilled: 57,
    payDays: 21, deliveryDays: 4, coversMyProducts: 12, ...ids(11),
    // §3.14: Al Shifa's WhatsApp gets its own number
    contact: contact('Mohammed Al Shahrani', 'محمد الشهراني', 'Accounts', 'الحسابات', phone(5, 1101), 'accounts@alshifa-complex.example', phone(5, 1102)),
    criteria: crit(4.5, 4.6, 4.3, 4.4),
  },
  {
    id: 'prv-al-nukhba', name: t('Al Nukhba Medical Est.', 'مؤسسة النخبة الطبية'), type: t('Medical supplies', 'مستلزمات طبية'), city: RIYADH,
    relations: ['buyer', 'supplier'], status: 'active', verified: true, rating: 4.3, ratingsCount: 41, onTimePct: 84, ordersFulfilled: 41,
    payDays: 18, deliveryDays: 5, coversMyProducts: 10, ...ids(12),
    contact: contact('Yousef Al Malki', 'يوسف المالكي', 'Sales manager', 'مدير المبيعات', phone(0, 1201), 'sales@alnukhba-med.example'),
    criteria: crit(4.1, 4.3, 4.4, 4.2),
  },
  {
    id: 'prv-al-basma', name: t('Al Basma Clinics', 'عيادات البسمة'), type: t('Dental clinics', 'عيادات أسنان'), city: RIYADH,
    relations: ['buyer'], status: 'active', verified: true, rating: null, ratingsCount: 0, onTimePct: null, ordersFulfilled: 0,
    payDays: 25, deliveryDays: null, coversMyProducts: 0, ...ids(13),
    contact: contact('Dr. Hind Al Saleh', 'د. هند الصالح', 'Clinic manager', 'مديرة العيادات', phone(4, 1301), 'purchasing@albasma-clinics.example'),
    criteria: null,
  },
  {
    id: 'prv-al-riaya-dispensary', name: t('Al Riaya Dispensary', 'مستوصف الرعاية'), type: t('Dispensary', 'مستوصف'), city: t('Al Kharj', 'الخرج'),
    relations: ['buyer'], status: 'late-payer', verified: true, rating: null, ratingsCount: 0, onTimePct: null, ordersFulfilled: 0,
    payDays: 40, deliveryDays: null, coversMyProducts: 0, ...ids(14),
    contact: contact('Bandar Al Dossary', 'بندر الدوسري', 'Administration', 'الإدارة', phone(9, 1401), 'admin@alriaya-dispensary.example'),
    criteria: null,
  },
  {
    // §3.17 rename: was "Al Dawaa Al Awal Pharmacy" «صيدلية الدواء الأول»
    id: 'prv-al-yasmeen', name: t('Al Yasmeen Al Oula Pharmacy', 'صيدلية الياسمين الأولى'), type: t('Pharmacy', 'صيدلية'), city: RIYADH,
    relations: ['buyer', 'supplier'], status: 'active', verified: true, rating: 4.9, ratingsCount: 212, onTimePct: 97, ordersFulfilled: 212,
    payDays: 15, deliveryDays: 2, coversMyProducts: 16, ...ids(15),
    contact: contact('Rakan Al Anazi', 'راكان العنزي', 'Purchasing', 'المشتريات', phone(5, 1501), 'orders@alyasmeen-pharmacy.example'),
    criteria: crit(4.9, 4.9, 4.7, 4.9),
  },
]

// frame: Directory 144:10553 / 140:2171 (4 visible rows; the rest is generated filler)
// Directory contacts (Wave 5): placeholder sales desks so «راسلهم» has somewhere to go (decision 17 placeholders).
const desk = (n, slug) => ({ contact: { name: t('Sales desk', 'مكتب المبيعات'), title: t('Sales', 'المبيعات'), phone: phone(4, 4100 + n), email: `sales@${slug}.example`, whatsapp: phone(4, 4100 + n) } })

export const directory = [
  { id: 'prv-al-mada', name: t('Al Mada Medical Supplies Co.', 'شركة المدى للمستلزمات الطبية'), type: t('Supplies depot', 'مستودع مستلزمات'), city: RIYADH, relations: ['directory'], status: 'verified', verified: true, rating: 4.8, ratingsCount: 126, deliveryDays: 2, coversMyProducts: 18, ...ids(21), ...desk(21, 'al-mada') },
  // §3.17 rename + decision 11 (no medicines in Supply): was "Hayat Pharma Distribution Co." «شركة حياة لتوزيع الأدوية»
  { id: 'prv-al-murjan', name: t('Al Murjan Medical Supplies Distribution Co.', 'شركة المرجان لتوزيع المستلزمات الطبية'), type: t('Supplies distributor', 'موزّع مستلزمات'), city: t('Jeddah', 'جدة'), relations: ['directory'], status: 'verified', verified: true, rating: 4.5, ratingsCount: 342, deliveryDays: 3, coversMyProducts: 11, ...ids(22), ...desk(22, 'al-murjan') },
  { id: 'prv-al-salam', name: t('Al Salam Specialist Hospital', 'مستشفى السلام التخصصي'), type: t('Hospital (sells surplus)', 'مستشفى (يبيع الفائض)'), city: RIYADH, relations: ['directory'], status: 'verified', verified: true, rating: 4.4, ratingsCount: 58, deliveryDays: 1, coversMyProducts: 7, ...ids(23), ...desk(23, 'al-salam') },
  { id: 'prv-al-aman', name: t('Al Aman Medical Devices Est.', 'مؤسسة الأمان للأجهزة الطبية'), type: t('Medical devices', 'أجهزة طبية'), city: t('Al Khobar', 'الخبر'), relations: ['directory'], status: 'in-review', verified: false, rating: 4.1, ratingsCount: 87, deliveryDays: 4, coversMyProducts: 5, ...ids(24), ...desk(24, 'al-aman') },
]

// frame: Incoming RFQs 65:17530 / 60:2254 · Dashboard 27:22577 (buyers named in RFQs)
export const rfqBuyers = [
  // §3.17 rename: was "Al Rayyan Specialist Hospital" «مستشفى الريان التخصصي» (matches a real Riyadh hospital)
  ['prv-al-wurud', 'Al Wurud Specialist Hospital', 'مستشفى الورود التخصصي', 'Hospital', 'مستشفى'],
  ['prv-al-nada-clinics', 'Al Nada Clinics Complex', 'مجمع عيادات الندى', 'Clinics complex', 'مجمع عيادات'],
  // §3.17 rename: was "Al Faisaliah Clinic" «مستوصف الفيصلية» (decision 6.31)
  ['prv-al-khuzama', 'Al Khuzama Clinic', 'مستوصف الخزامى', 'Clinic', 'مستوصف'],
  ['prv-al-amal-hospital', 'Al Amal Private Hospital', 'مستشفى الأمل الأهلي', 'Hospital', 'مستشفى'],
  // §3.17 rename: was "Dar Al Shifa Clinics" «عيادات دار الشفاء»
  ['prv-dar-al-afiya', 'Dar Al Afiya Clinics', 'عيادات دار العافية', 'Clinics', 'عيادات'],
  ['prv-al-nukhba-complex', 'Al Nukhba Medical Complex', 'مجمع النخبة الطبي', 'Medical complex', 'مجمع طبي'],
  // §3.17 renames: were "Al Salama General Hospital" «مستشفى السلامة العام» and "First Care Center" «مركز الرعاية الأولى» (decision 6.31)
  ['prv-al-sanabel', 'Al Sanabel General Hospital', 'مستشفى السنابل العام', 'Hospital', 'مستشفى'],
  ['prv-al-masar', 'Al Masar Care Center', 'مركز المسار للرعاية', 'Medical center', 'مركز طبي'],
  ['prv-riyadh-smile', 'Riyadh Smile Dental Clinic', 'عيادة ابتسامة الرياض للأسنان', 'Dental clinic', 'عيادة أسنان'],
  ['prv-al-amal-dispensary', 'Al Amal Dispensary', 'مستوصف الأمل', 'Dispensary', 'مستوصف'],
  // three more buyers so "Buy from me" has 18 (generated filler, generic names)
  ['prv-al-hayah-clinic', 'Al Hayah Family Clinic', 'عيادة الحياة للأسرة', 'Clinic', 'عيادة'],
  ['prv-al-majd-pharmacy', 'Al Majd Pharmacy', 'صيدلية المجد', 'Pharmacy', 'صيدلية'],
  ['prv-al-rawdah-center', 'Al Rawdah Medical Center', 'مركز الروضة الطبي', 'Medical center', 'مركز طبي'],
].map(([id, en, ar, typeEn, typeAr], i) => ({
  id, name: t(en, ar), type: t(typeEn, typeAr), city: RIYADH, relations: ['buyer'], status: 'active', verified: true,
  rating: null, ratingsCount: 0, deliveryDays: null, coversMyProducts: 0, ...ids(31 + i),
  contact: contact('Purchasing', 'المشتريات', 'Purchasing', 'المشتريات', phone(3, 3101 + i), `purchasing@${id.slice(4)}.example`),
}))
