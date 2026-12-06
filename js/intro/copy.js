const labels = {
  en: ['Skip intro', 'Loading the journey…', 'Replay intro', 'Africa', 'North Africa', 'Egypt', 'Mediterranean Coast', 'El Alamein', 'Sidi Abdel Rahman', 'Sidi Heneish, Egypt', 'Kilo 241', 'Sidi Heneish · Egypt', 'Approximate destination area', 'Illustrative scenery', 'Journey progress'],
  ar: ['تخطّي المقدمة', 'جارٍ تحميل الرحلة…', 'إعادة عرض المقدمة', 'أفريقيا', 'شمال أفريقيا', 'مصر', 'ساحل البحر المتوسط', 'العلمين', 'سيدي عبد الرحمن', 'سيدي حنيش، مصر', 'الكيلو ٢٤١', 'سيدي حنيش · مصر', 'المنطقة التقريبية للوجهة', 'مشهد توضيحي', 'تقدّم الرحلة'],
  el: ['Παράλειψη εισαγωγής', 'Φόρτωση διαδρομής…', 'Επανάληψη εισαγωγής', 'Αφρική', 'Βόρεια Αφρική', 'Αίγυπτος', 'Μεσογειακή ακτή', 'Ελ Αλαμέιν', 'Σίντι Αμπντέλ Ραχμάν', 'Σίντι Χενέις, Αίγυπτος', 'Χιλιόμετρο 241', 'Σίντι Χενέις · Αίγυπτος', 'Περιοχή προορισμού κατά προσέγγιση', 'Ενδεικτικό τοπίο', 'Πρόοδος διαδρομής'],
  'zh-CN': ['跳过序幕', '正在载入旅程…', '重播序幕', '非洲', '北非', '埃及', '地中海沿岸', '阿拉曼', '西迪阿卜杜勒拉赫曼', '埃及西迪赫奈什', '241 公里处', '西迪赫奈什 · 埃及', '目的地大致区域', '示意风景', '旅程进度']
};
const keys = ['skip', 'loading', 'replay', 'africa', 'northAfrica', 'egypt', 'mediterranean', 'alamein', 'abdel', 'sidi', 'kilo', 'area', 'approximate', 'illustration', 'journey'];

const geographicReferences = {
  libya: { en: 'Libya', ar: 'ليبيا', el: 'Λιβύη', 'zh-CN': '利比亚' },
  nileDelta: { en: 'Nile Delta', ar: 'دلتا النيل', el: 'Δέλτα του Νείλου', 'zh-CN': '尼罗河三角洲' }
};

export const introText = (language, key) =>
  geographicReferences[key]?.[language] ?? (labels[language] ?? labels.en)[keys.indexOf(key)];
