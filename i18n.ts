import { AppLanguage, Opportunity, OpportunityType } from './types';

export const INTEREST_TRANSLATIONS_AR: Record<string, string> = {
  "Coding": "البرمجة",
  "AI": "الذكاء الاصطناعي",
  "Robotics": "الروبوتات",
  "Web Design": "تصميم المواقع",
  "Data Science": "علوم البيانات",
  "Mathematics": "الرياضيات",
  "Physics": "الفيزياء",
  "Biology": "الأحياء",
  "Psychology": "علم النفس",
  "History": "التاريخ",
  "Philosophy": "الفلسفة",
  "Literature": "الأدب",
  "Journalism": "الصحافة",
  "Photography": "التصوير الفوتوغرافي",
  "Film Making": "صناعة الأفلام",
  "Graphic Design": "التصميم الجرافيكي",
  "Fashion": "الأزياء",
  "Music": "الموسيقى",
  "Acting": "التمثيل",
  "Debating": "المناظرات",
  "Public Speaking": "الإلقاء والخطابة",
  "Entrepreneurship": "ريادة الأعمال",
  "Marketing": "التسويق",
  "Economics": "الاقتصاد",
  "Law": "القانون",
  "Football": "كرة القدم",
  "Basketball": "كرة السلة",
  "Tennis": "التنس",
  "Swimming": "السباحة",
  "Cricket": "الكريكيت",
  "Volleyball": "الكرة الطائرة",
  "Rugby": "الرجبي",
  "Padel": "البادل",
  "Martial Arts": "الفنون القتالية",
  "Gymnastics": "الجمباز",
  "Athletics": "ألعاب القوى",
  "Cycling": "ركوب الدراجات",
  "Golf": "الجولف",
  "Baseball": "البيسبول",
  "Yoga": "اليوغا",
  "Meditation": "التأمل",
  "Cooking": "الطبخ",
  "Gardening": "البستنة",
  "Hiking": "المشي الجبلي",
  "Community Service": "خدمة المجتمع"
};

export const OPPORTUNITY_TYPE_TRANSLATIONS_AR: Record<OpportunityType, string> = {
  [OpportunityType.INTERNSHIP]: "تدريب عملي",
  [OpportunityType.SCHOLARSHIP]: "منحة دراسية",
  [OpportunityType.COMPETITION]: "مسابقة",
  [OpportunityType.VOLUNTEER]: "تطوع",
  [OpportunityType.JOB]: "وظيفة",
  [OpportunityType.WORKSHOP]: "ورشة عمل",
  [OpportunityType.COURSE]: "دورة تدريبية",
  [OpportunityType.FELLOWSHIP]: "زمالة",
  [OpportunityType.MENTORSHIP]: "إرشاد وتوجيه"
};

export const GENDER_OPTIONS = ['Female', 'Male'] as const;

export const GENDER_TRANSLATIONS_AR: Record<string, string> = {
  'Female': 'أنثى',
  'Male': 'ذكر'
};

export const translateInterest = (interest: string, lang: AppLanguage): string => {
  if (lang === 'ar') {
    return INTEREST_TRANSLATIONS_AR[interest] || interest;
  }
  return interest;
};

export const translateOpportunityType = (type: OpportunityType | 'All', lang: AppLanguage): string => {
  if (lang === 'ar') {
    if (type === 'All') return 'الكل';
    return OPPORTUNITY_TYPE_TRANSLATIONS_AR[type] || type;
  }
  return type;
};

export const translateGender = (gender: string, lang: AppLanguage): string => {
  if (lang === 'ar') {
    return GENDER_TRANSLATIONS_AR[gender] || gender;
  }
  return gender;
};

export const RESOURCE_TRANSLATIONS_AR: Record<string, {
  title: string;
  category: string;
  readTime: string;
  description: string;
  fullContent: string[];
  keyTips: string[];
}> = {
  'res-cv': {
    title: "كتابة سيرة ذاتية متميزة للتدريبات والمنح الدراسية",
    category: "المسار المهني",
    readTime: "5 دقائق",
    description: "تعلّم كيف تنسّق إنجازاتك وتعبّر عنها بالأرقام لتلفت أنظار مسؤولي التوظيف والمنح حول العالم.",
    fullContent: [
      "حافظ على أن تكون السيرة الذاتية من صفحة واحدة فقط في بداياتك المهنية والأكاديمية.",
      "استخدم صيغة X-Y-Z: أنجزتُ [X]، مُقاساً بـ [Y]، من خلال القيام بـ [Z].",
      "خصّص الكلمات المفتاحية لتطابق وصف الفرصة أو التدريب المطلوب مباشرة.",
      "أبرز الأدوار القيادية، والمشاريع البرمجية المستقلة، والأبحاث، وهاكاثونات البرمجة."
    ],
    keyTips: [
      "قم بقياس نتائجك بأرقام وإحصاءات حقيقية.",
      "صدّر الملف بصيغة PDF نظيفة بدون رسومات معقدة قد تربك أنظمة الفرز الآلي (ATS).",
      "راجع الإملاء والقواعد اللغوية بعناية قبل الإرسال."
    ]
  },
  'res-scholarships': {
    title: "كيف تفوز بالمنح الدراسية الدولية التنافسية",
    category: "التعليم",
    readTime: "8 دقائق",
    description: "الدليل الشامل لكتابة خطابات الدافع الشخصية، والحصول على خطابات توصية قوية، واجتياز المقابلات بنجاح.",
    fullContent: [
      "ابدأ التحضير قبل 6 إلى 9 أشهر من فتح باب التقديم للمنح.",
      "تعرّف على رسالة المنحة المحددة: ما نوع صنّاع التغيير الذين تبحث عنهم؟",
      "ابنِ قصة شخصية أصيلة تربط بين تجاربك السابقة ورؤيتك للمستقبل.",
      "اطلب خطابات التوصية من مرشديك مبكراً وزوّدهم بملخص موجز لأبرز إنجازاتك."
    ],
    keyTips: [
      "لا ترسل أبداً خطاب دافع عام أو مكرراً.",
      "ركّز على الأثر: ماذا ستقدّم لمجتمعك بعد المنحة؟",
      "أظهر مرونتك وقدرتك على تجاوز التحديات والصعوبات."
    ]
  },
  'res-branding': {
    title: "أساسيات العلامة الشخصية للمبتكرين الشباب",
    category: "النمو الشخصي",
    readTime: "4 دقائق",
    description: "ابنِ حضوراً رقمياً حقيقياً ومؤثراً على لينكدإن وجيت هب يجذب إليك الفرص القيّمة.",
    fullContent: [
      "اكتب عنواناً تعريفياً واضحاً يبيّن ماذا تفعل، وما الذي يثير فضولك، ومن تساعد.",
      "وثّق رحلة تعلّمك علناً: شارك الدروس المستفادة من مشاريعك الجانبية والكتب التي تقرأها.",
      "حافظ على مشاريعك المثبّتة في جيت هب موثقة بشكل جيد مع روابط معاينة مباشرة وملفات README مرتّبة."
    ],
    keyTips: [
      "الاستمرارية أهم من المثالية: انشر مرة أو مرتين أسبوعياً.",
      "تفاعل بصدق مع أقرانك وصنّاع المحتوى في مجالك.",
      "أضف صورة شخصية احترافية وودودة وغلافاً يعكس اهتماماتك."
    ]
  },
  'res-interview': {
    title: "إتقان المقابلات السلوكية والتقنية",
    category: "المسار المهني",
    readTime: "6 دقائق",
    description: "كيف تستخدم طريقة STAR للإجابة عن الأسئلة السلوكية الصعبة بهدوء وثقة عالية.",
    fullContent: [
      "نظّم كل إجابة سلوكية وفق منهجية STAR: الموقف، المهمة، الإجراء، النتيجة.",
      "جهّز 4 إلى 5 قصص مرنة تغطي حل النزاعات، والتحديات التقنية، والقيادة.",
      "اطرح دائماً سؤالين أو ثلاثة أسئلة مدروسة في نهاية المقابلة لإظهار شغفك الحقيقي."
    ],
    keyTips: [
      "خصّص 70% من حديثك لإجراءاتك أنت والنتائج التي حققتها.",
      "تدرّب على مقابلات تجريبية بصوت عالٍ أو سجّل نفسك لتقييم الأداء.",
      "أرسل رسالة شكر مهذبة ومختصرة خلال 24 ساعة."
    ]
  },
  'res-volunteering': {
    title: "دليل العمل التطوعي وصناعة الأثر المجتمعي",
    category: "الأثر المجتمعي",
    readTime: "7 دقائق",
    description: "اكتشف مبادرات مجتمعية ومنظمات غير ربحية محلية وعن بُعد تناسب شغفك وتعزز مهاراتك القيادية.",
    fullContent: [
      "اختر عملاً تطوعياً ينمّي مهارات تريد تقويتها (مثل التدريس، تنظيم الفعاليات، تحليل البيانات).",
      "ابحث عن الفروع الطلابية للمنظمات العالمية (مثل شباب الأمم المتحدة، روتاري، الصليب الأحمر).",
      "وثّق ساعاتك التطوعية المعتمدة واطلب شهادات تقدير وخطابات اعتراف بها."
    ],
    keyTips: [
      "التزم بانتظام لمدة 3 إلى 6 أشهر على الأقل لتحقيق أثر ملموس.",
      "بادر باقتراح حلول إبداعية للتحديات التي تواجه المجتمع.",
      "تأمل بانتظام فيما تعلّمته وأضفته من خلال هذه التجربة."
    ]
  },
  'res-cold-email': {
    title: "مراسلة الأساتذة والمؤسسين لطلب الإرشاد والتوجيه",
    category: "التواصل المهني",
    readTime: "5 دقائق",
    description: "نموذج الرسالة المكون من 3 فقرات الذي يحقق معدل استجابة مرتفعاً من القادة والخبراء المشغولين.",
    fullContent: [
      "الفقرة الأولى: إشادة محددة ببحث أو مشروع أو بودكاست قدّموه مؤخراً.",
      "الفقرة الثانية: جملة واحدة موجزة تعرّف فيها بنفسك وخلفيتك ذات الصلة.",
      "الفقرة الثالثة: طلب بسيط وواضح: لقاء افتراضي قصير لمدة 10-15 دقيقة أو نصيحة حول سؤال محدد."
    ],
    keyTips: [
      "احرص على أن يكون إجمالي الرسالة أقل من 120 كلمة.",
      "لا تطلب وظيفة مباشرة في الرسالة الأولى.",
      "أرسل متابعة مهذبة واحدة بعد 5 أيام عمل في حال عدم الرد."
    ]
  }
};

export const UI_TEXT = {
  en: {
    brandName: "Bloom Opportunities",
    visitor: "Visitor",
    switchLangLabel: "عربي",
    switchLangAria: "Switch to Arabic",
    languageSettingTitle: "App Language",
    languageSettingDesc: "Choose whether to display the entire app and opportunities in English or Arabic.",
    langEnglish: "English",
    langArabic: "العربية",
    tabs: {
      feed: "For You",
      discover: "Discover",
      bookmarks: "Saved",
      resources: "Resources",
      profile: "Profile"
    },
    forYou: {
      title: "For You",
      subtitle: "Matched opportunities according to your profile & interests",
      refreshBtn: "Discover fresh results",
      refreshingBtn: "Discovering...",
      translatingBadge: "Translating opportunities to Arabic...",
      loadingText: "Finding matched opportunities...",
      fallbackReason: "Curated matches based on your latest profile and interests.",
      refreshNotice: "Search is refreshing with best matches!",
      emptyTitle: "No specific matches found yet",
      emptyDesc: "Click \"Discover fresh results\" above or refine your interests and qualifications in your Profile.",
      showingCount: (shown: number, total: number) => `Showing ${shown} of ${total} opportunities`,
      showMore: (remaining: number) => `Show more (${remaining} left)`
    },
    discover: {
      title: "Discover",
      subtitle: "Search and explore all verified opportunities worldwide",
      searchPlaceholder: "Search opportunities by title, field, company, keyword, or city...",
      emptyTitle: "No opportunities found",
      emptyDesc: "Try searching for different keywords, clear your query, or switch filters.",
      showingCount: (shown: number, total: number) => `Showing ${shown} of ${total} opportunities`,
      showMore: (remaining: number) => `Show more (${remaining} left)`
    },
    saved: {
      title: "Saved",
      subtitle: "All your saved opportunities and bookmarked resource guides",
      oppsHeading: "Saved Opportunities",
      oppsEmpty: "No opportunities saved yet. Tap the bookmark icon on any opportunity card to save it here.",
      resourcesHeading: "Saved Guides & Resources",
      resourcesEmpty: "No guides saved yet. Browse the \"Resources\" tab and click the bookmark button on any guide to save it here.",
      readSuffix: "read",
      readGuide: "Read Guide",
      removeSavedResource: "Remove saved resource"
    },
    resources: {
      title: "Resource Guides",
      subtitle: "Expert frameworks and strategies to win opportunities",
      guidesAvailable: "Guides Available",
      readSuffix: "read",
      readGuide: "Read Guide",
      saveResource: "Save resource",
      removeResource: "Remove from saved",
      coreMethodology: "Core Methodology",
      proTips: "Pro Tips For Success",
      closeGuide: "Close Guide",
      saveToBookmarks: "Save to bookmarks"
    },
    profile: {
      title: "Your Bloom Profile",
      subtitle: "Personalize your information, target interests, and qualifications so our AI can curate matching opportunities for you.",
      fullName: "Full Name",
      fullNamePlaceholder: "e.g. Alex Rivera",
      age: "Age",
      agePlaceholder: "e.g. 19",
      location: "Location",
      locationPlaceholder: "e.g. San Francisco, CA or London, UK",
      detectLocation: "Auto-detect current location",
      detectingLocation: "Detecting current location...",
      geoUnsupported: "Geolocation is not supported by your browser",
      locationUpdated: "Location updated successfully!",
      coordsDetected: "Coordinates detected",
      locationFailed: "Could not detect location. Please type manually.",
      interestsLabel: "Your Interests",
      selectedCount: "selected",
      interestsDesc: "Tap any button to select or deselect. Selected interests change color to highlight your focus areas.",
      addOtherInterest: "Add other interest...",
      addBtn: "Add",
      oppTypesLabel: "Target Opportunity Types",
      oppTypesDesc: "Pick which categories of opportunities you want prioritized in your recommendations.",
      qualificationsLabel: "Qualifications & Background",
      aiAnalyzed: "AI Analyzed",
      qualificationsDesc: "Type a descriptive paragraph of your academic background, certifications, technical skills, and past accomplishments. Our AI reads this to directly match your \"For You\" opportunities.",
      qualificationsPlaceholder: "e.g. Second-year student studying Computer Science and Cognitive Science. Experience with React, Python, and statistical modeling. Awarded top 3 in Regional High School Hackathon 2024, CPR certified, and actively volunteering as an academic tutor in local youth programs...",
      saveBtn: "Update My Profile",
      saveSuccess: "Profile Updated Successfully!"
    },
    card: {
      freshMatch: "Fresh Match",
      officialWebsite: "Official Website",
      removeBookmark: "Remove from saved",
      saveBookmark: "Save opportunity"
    },
    modal: {
      timeframe: "Timeframe",
      location: "Location",
      source: "Source",
      webResult: "Web Result",
      bloomInsight: "Bloom Insight",
      detailedRequirements: "Detailed Requirements",
      applicationTools: "Application Tools",
      copyPitch: "Copy Quick Pitch",
      copiedPitch: "Copied Pitch!",
      eligibility: "Eligibility",
      openApplication: "Open Official Application",
      saveBookmark: "Save opportunity",
      removeBookmark: "Remove from saved",
      translatingDetails: "Translating full details...",
      buildPitch: (name: string, title: string, org: string, hobbies: string) =>
        `Hi! I'm ${name}. I'm very interested in the ${title} role at ${org}. My background in ${hobbies} makes me a great fit for your goals. Looking forward to hearing from you!`,
      pitchPreview: (name: string, title: string) =>
        `"Hi! I'm ${name}. I'm very interested in the ${title} role..."`
    },
    onboarding: {
      welcomeTitle: "Welcome to Bloom Opportunities.",
      welcomeBodyStart: "A place where you nourish and grow by finding opportunities that are ",
      welcomeBodyHighlight: "suitable for you",
      welcomeBodyEnd: " and tailored for your journey.",
      startBtn: "Help me build my future!",
      step1Title: "Hello there!",
      step1Subtitle: "What is your name and how do you identify?",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. Alex Rivera",
      step2Title: "Basics.",
      step2Subtitle: "How old are you and where are you based?",
      agePlaceholder: "Age",
      locationPlaceholder: "Location (City or Country)",
      locationError: "Hmm, that location doesn't seem quite right. Please enter a real city or country!",
      verifying: "Verifying",
      useCurrentLocation: "Use My Current Location",
      localRegion: "Local Region",
      step3Title: "Interests.",
      step3Subtitle: "Pick at least one activity you enjoy so I can find matches for you.",
      otherInterests: "Other Interests",
      anythingElse: "Anything else?",
      step4Title: "Achievements.",
      step4Quote: "\"Every small win is a petal in your bloom. If you've ever helped a friend, learned a skill, or finished a tough project—that counts!\"",
      justStarting: "I'm just starting my journey",
      noMajorAchievements: "I don't have major achievements yet",
      encouragementQuote: "\"Don't sweat the start line—every giant was once a seed just like you. Your journey begins right here, right now.\"",
      encouragementSub: "I'll focus on your interests and goals to find the perfect starting points for you!",
      achievementPlaceholder: (n: number) => `Achievement #${n} (e.g., Chess Club, Volunteering)`,
      addMore: "Add More",
      step5Title: "Goals.",
      step5Subtitle: "What are you looking for? Pick at least one to continue.",
      back: "Back",
      continueBtn: "Continue",
      thinking: "Thinking...",
      finishBtn: "Bloom My Feed!",
      changeLanguage: "Change Language"
    }
  },
  ar: {
    brandName: "فرص بلوم",
    visitor: "زائر",
    switchLangLabel: "EN",
    switchLangAria: "Switch to English",
    languageSettingTitle: "لغة التطبيق",
    languageSettingDesc: "اختر عرض التطبيق بالكامل والفرص باللغة العربية أو الإنجليزية.",
    langEnglish: "English",
    langArabic: "العربية",
    tabs: {
      feed: "لك",
      discover: "استكشف",
      bookmarks: "المحفوظات",
      resources: "الموارد",
      profile: "الملف الشخصي"
    },
    forYou: {
      title: "لك",
      subtitle: "فرص متوافقة مع ملفك الشخصي واهتماماتك ومؤهلاتك",
      refreshBtn: "اكتشف نتائج جديدة",
      refreshingBtn: "جارٍ الاستكشاف...",
      translatingBadge: "جارٍ ترجمة الفرص إلى العربية...",
      loadingText: "جارٍ البحث عن الفرص المناسبة لك...",
      fallbackReason: "فرص منتقاة بناءً على أحدث بيانات ملفك الشخصي واهتماماتك.",
      refreshNotice: "جارٍ تحديث البحث بأفضل الفرص المتوافقة!",
      emptyTitle: "لم يتم العثور على مطابقات محددة بعد",
      emptyDesc: "اضغط على \"اكتشف نتائج جديدة\" بالأعلى أو حدّث اهتماماتك ومؤهلاتك في ملفك الشخصي.",
      showingCount: (shown: number, total: number) => `عرض ${shown} من أصل ${total} فرصة`,
      showMore: (remaining: number) => `عرض المزيد (${remaining} متبقية)`
    },
    discover: {
      title: "استكشف",
      subtitle: "ابحث واستكشف جميع الفرص الموثقة حول العالم",
      searchPlaceholder: "ابحث عن الفرص بالعنوان أو المجال أو الجهة أو المدينة...",
      emptyTitle: "لم يتم العثور على فرص",
      emptyDesc: "جرّب البحث بكلمات مفتاحية مختلفة أو امسح البحث أو غيّر التصنيف.",
      showingCount: (shown: number, total: number) => `عرض ${shown} من أصل ${total} فرصة`,
      showMore: (remaining: number) => `عرض المزيد (${remaining} متبقية)`
    },
    saved: {
      title: "المحفوظات",
      subtitle: "جميع الفرص المحفوظة وأدلة الموارد التي أضفتها إلى قائمتك",
      oppsHeading: "الفرص المحفوظة",
      oppsEmpty: "لا توجد فرص محفوظة بعد. اضغط على أيقونة الحفظ في أي فرصة لإضافتها هنا.",
      resourcesHeading: "الأدلة والموارد المحفوظة",
      resourcesEmpty: "لا توجد أدلة محفوظة بعد. تصفح قسم \"الموارد\" واضغط على أيقونة الحفظ في أي دليل لإضافته هنا.",
      readSuffix: "قراءة",
      readGuide: "اقرأ الدليل",
      removeSavedResource: "إزالة المورد من المحفوظات"
    },
    resources: {
      title: "أدلة الموارد",
      subtitle: "استراتيجيات وإرشادات عملية تساعدك على الفوز بالفرص",
      guidesAvailable: "أدلة متاحة",
      readSuffix: "قراءة",
      readGuide: "اقرأ الدليل",
      saveResource: "حفظ الدليل",
      removeResource: "إزالة من المحفوظات",
      coreMethodology: "المنهجية الأساسية",
      proTips: "نصائح احترافية للنجاح",
      closeGuide: "إغلاق الدليل",
      saveToBookmarks: "حفظ في المحفوظات"
    },
    profile: {
      title: "ملفك في بلوم",
      subtitle: "خصّص معلوماتك واهتماماتك ومؤهلاتك ليقوم الذكاء الاصطناعي بانتقاء الفرص الأنسب لك.",
      fullName: "الاسم الكامل",
      fullNamePlaceholder: "مثال: سارة أحمد",
      age: "العمر",
      agePlaceholder: "مثال: 19",
      location: "الموقع الجغرافي",
      locationPlaceholder: "مثال: القاهرة، مصر أو دبي، الإمارات",
      detectLocation: "تحديد موقعي الحالي تلقائياً",
      detectingLocation: "جارٍ تحديد موقعك الحالي...",
      geoUnsupported: "ميزة تحديد الموقع غير مدعومة في متصفحك",
      locationUpdated: "تم تحديث الموقع بنجاح!",
      coordsDetected: "تم تحديد الإحداثيات",
      locationFailed: "تعذّر تحديد الموقع تلقائياً. يرجى كتابته يدوياً.",
      interestsLabel: "اهتماماتك",
      selectedCount: "محدد",
      interestsDesc: "اضغط على أي خيار لتحديده أو إلغاء تحديده. تتلوّن الاهتمامات المختارة لتمييز مجالات تركيزك.",
      addOtherInterest: "أضف اهتماماً آخر...",
      addBtn: "إضافة",
      oppTypesLabel: "أنواع الفرص المطلوبة",
      oppTypesDesc: "اختر فئات الفرص التي تريد إعطاءها الأولوية في توصياتك.",
      qualificationsLabel: "المؤهلات والخبرة",
      aiAnalyzed: "تحليل ذكي",
      qualificationsDesc: "اكتب فقرة توضّح خلفيتك الدراسية وشهاداتك ومهاراتك وإنجازاتك السابقة، ليقرأها النظام ويطابقها مباشرة مع فرص صفحة \"لك\".",
      qualificationsPlaceholder: "مثال: طالبة في السنة الثانية بتخصص علوم الحاسوب. لدي خبرة في React و Python وتنظيم الفعاليات الطلابية. حاصلة على مركز متقدم في هاكاثون البرمجة، وأتطوع في تعليم الطلاب...",
      saveBtn: "تحديث ملفي الشخصي",
      saveSuccess: "تم تحديث الملف الشخصي بنجاح!"
    },
    card: {
      freshMatch: "فرصة جديدة",
      officialWebsite: "الموقع الرسمي",
      removeBookmark: "إزالة من المحفوظات",
      saveBookmark: "حفظ الفرصة"
    },
    modal: {
      timeframe: "الإطار الزمني",
      location: "الموقع",
      source: "المصدر",
      webResult: "نتيجة ويب",
      bloomInsight: "رؤية بلوم الذكية",
      detailedRequirements: "المتطلبات والتفاصيل",
      applicationTools: "أدوات التقديم",
      copyPitch: "نسخ رسالة تعريف سريعة",
      copiedPitch: "تم نسخ الرسالة!",
      eligibility: "شروط الأهلية",
      openApplication: "افتح رابط التقديم الرسمي",
      saveBookmark: "حفظ الفرصة",
      removeBookmark: "إزالة من المحفوظات",
      translatingDetails: "جارٍ ترجمة التفاصيل الكاملة...",
      buildPitch: (name: string, title: string, org: string, hobbies: string) =>
        `مرحباً! أنا ${name}. يسعدني التقديم على فرصة "${title}" لدى ${org}. أعتقد أن خلفيتي واهتماماتي في ${hobbies} تجعلني مناسباً تماماً لأهدافكم. أتطلع للتواصل معكم!`,
      pitchPreview: (name: string, title: string) =>
        `"مرحباً! أنا ${name}. يسعدني التقديم على فرصة ${title}..."`
    },
    onboarding: {
      welcomeTitle: "أهلاً بك في فرص بلوم.",
      welcomeBodyStart: "مساحتك للنمو والتطوّر من خلال اكتشاف فرص ",
      welcomeBodyHighlight: "مناسبة لك تماماً",
      welcomeBodyEnd: " ومصمّمة لرحلتك المستقبلية.",
      startBtn: "ساعدني في بناء مستقبلي!",
      step1Title: "أهلاً بك!",
      step1Subtitle: "ما اسمك وكيف تفضّل تعريف نفسك؟",
      fullNameLabel: "الاسم الكامل",
      fullNamePlaceholder: "مثال: سارة أحمد",
      step2Title: "معلومات أساسية.",
      step2Subtitle: "كم عمرك وأين تقيم حالياً؟",
      agePlaceholder: "العمر",
      locationPlaceholder: "الموقع (المدينة أو الدولة)",
      locationError: "يبدو أن هذا الموقع غير واضح. يرجى إدخال مدينة أو دولة حقيقية!",
      verifying: "جارٍ التحقق",
      useCurrentLocation: "استخدام موقعي الحالي",
      localRegion: "المنطقة المحلية",
      step3Title: "الاهتمامات.",
      step3Subtitle: "اختر نشاطاً واحداً على الأقل تستمتع به حتى نجد لك أفضل الفرص.",
      otherInterests: "اهتمامات أخرى",
      anythingElse: "أي شيء آخر؟",
      step4Title: "الإنجازات.",
      step4Quote: "\"كل إنجاز صغير هو خطوة كبيرة نحو مستقبلك. إن ساعدت صديقاً، أو تعلّمت مهارة، أو أنهيت مشروعاً صعباً — فكل ذلك يُحتسب!\"",
      justStarting: "أنا في بداية رحلتي",
      noMajorAchievements: "ليس لدي إنجازات كبيرة بعد",
      encouragementQuote: "\"لا تقلق بشأن نقطة البداية — كل نجاح عظيم بدأ بخطوة صغيرة مثلك تماماً. رحلتك تبدأ من هنا الآن.\"",
      encouragementSub: "سأركّز على اهتماماتك وأهدافك لأجد لك أفضل نقاط الانطلاق!",
      achievementPlaceholder: (n: number) => `إنجاز رقم ${n} (مثال: نادي الشطرنج، العمل التطوعي)`,
      addMore: "إضافة المزيد",
      step5Title: "الأهداف.",
      step5Subtitle: "ما الذي تبحث عنه؟ اختر خياراً واحداً على الأقل للمتابعة.",
      back: "رجوع",
      continueBtn: "متابعة",
      thinking: "جارٍ المعالجة...",
      finishBtn: "ابدأ رحلتي في بلوم!",
      changeLanguage: "تغيير اللغة"
    }
  }
} as const;

export const getLocalizedResource = <T extends {
  id: string;
  title: string;
  category: string;
  readTime: string;
  description: string;
  fullContent: string[];
  keyTips: string[];
}>(resource: T, lang: AppLanguage): T => {
  if (lang !== 'ar') return resource;
  const ar = RESOURCE_TRANSLATIONS_AR[resource.id];
  if (!ar) return resource;
  return {
    ...resource,
    ...ar
  };
};

/**
 * Provides immediate Arabic localization for common metadata phrases on opportunities
 * while full AI translation is running or if translation service is unavailable.
 */
export const localizeOpportunityFallback = (opp: Opportunity): Opportunity => {
  const translateCommon = (val: string): string => {
    if (!val) return val;
    return val
      .replace(/^Posted:\s*/i, 'تاريخ النشر: ')
      .replace(/^Based in:\s*/i, 'الموقع: ')
      .replace(/^Requirements:\s*/i, 'المتطلبات: ')
      .replace(/\bWorldwide Access\b/gi, 'متاح عالمياً')
      .replace(/\bWorldwide\b/gi, 'عالمي')
      .replace(/\bRemote\b/gi, 'عن بُعد')
      .replace(/\bRecent\b/gi, 'حديثاً')
      .replace(/\bActive\b/gi, 'نشط')
      .replace(/\bOngoing\b/gi, 'متاح حالياً')
      .replace(/\bVerified Web Result\b/gi, 'نتيجة ويب موثقة')
      .replace(/\bOfficial Website\b/gi, 'الموقع الرسمي')
      .replace(/\bNo description provided\.\b/gi, 'لا يوجد وصف متاح حالياً.')
      .replace(/\bUntitled Role\b/gi, 'فرصة غير معنونة')
      .replace(/\bUnknown\b/gi, 'غير محدد')
      .replace(/\bOpen to eligible applicants\b/gi, 'متاح للمتقدمين المؤهلين')
      .replace(/\bRemote \/ Online\b/gi, 'عن بُعد / عبر الإنترنت')
      .replace(/\bOnline\b/gi, 'عبر الإنترنت')
      .replace(/\bFindwork API\b/gi, 'منصة Findwork')
      .replace(/\bRemotive\.com\b/gi, 'منصة Remotive');
  };

  const translateTag = (tag: string): string => {
    const map: Record<string, string> = {
      'full_time': 'دوام كامل',
      'part_time': 'دوام جزئي',
      'contract': 'عقد',
      'internship': 'تدريب عملي',
      'freelance': 'عمل حر',
      'Job': 'وظيفة',
      'Internship': 'تدريب عملي',
      'Volunteer': 'عمل تطوعي',
      'Course': 'دورة تدريبية',
      'Scholarship': 'منحة دراسية',
      'Competition': 'مسابقة',
      'Workshop': 'ورشة عمل',
      'Fellowship': 'زمالة',
      'Mentorship': 'إرشاد وتوجيه',
      'Remote': 'عن بُعد',
      'Free': 'مجاني',
      'Online': 'عبر الإنترنت',
      'Entry-level': 'مبتدئ',
      'Mid-level': 'مستوى متوسط',
      'Senior': 'خبير',
      'Software Development': 'تطوير البرمجيات',
      'Design': 'التصميم',
      'Marketing': 'التسويق',
      'Data': 'البيانات',
      'Customer Service': 'خدمة العملاء',
      'Product': 'إدارة المنتجات',
      'Sales': 'المبيعات',
      'Writing': 'الكتابة',
      'Business': 'الأعمال',
      'Finance': 'المالية',
      'Human Resources': 'الموارد البشرية',
      'All others': 'مجالات أخرى',
      'Findwork': 'Findwork',
      'Remotive': 'Remotive'
    };
    return map[tag] || tag;
  };

  return {
    ...opp,
    eligibility: translateCommon(opp.eligibility),
    deadline: translateCommon(opp.deadline),
    location: translateCommon(opp.location),
    sourceTitle: opp.sourceTitle ? translateCommon(opp.sourceTitle) : opp.sourceTitle,
    summary: translateCommon(opp.summary),
    title: translateCommon(opp.title),
    organization: translateCommon(opp.organization),
    tags: (opp.tags || []).map(translateTag)
  };
};
