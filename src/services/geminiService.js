/**
 * Rule-Based AI Fitness Coach Simulation
 * egzersiz önerileri ve diyet önerileri motivasyon konuşmaları
 *
 * YENİ (Türkçe dil desteği): Bu dosya bir React bileşeni değil, bu yüzden
 * useLanguage() hook'unu kullanamıyor. AIChatbot.jsx artık seçili dili
 * (language) bir parametre olarak sendMessageToGemini() ve
 * getSuggestedQuestions()'a geçiriyor.
 *
 * ÖNEMLİ: Anahtar kelime eşleştirmesi (hasAny) hem İngilizce hem Türkçe
 * kelimeleri içeriyor - yani kullanıcı arayüz dili ne olursa olsun,
 * hangi dilde yazarsa yazsın (ör. "kramp" ya da "cramp") doğru cevap
 * eşleşiyor. Sadece DÖNEN CEVABIN dili `language` parametresine göre seçiliyor.
 */

const RESPONSES = {
  cramps: {
    en: `🦵 **Muscle Cramps Relief Guide**

⚡ **Immediate Actions:**
- Stop the activity immediately
- Gently stretch the affected muscle
- Massage the area slowly
- Apply heat (or cold if inflamed)

💧 **Hydration:**
- Drink water slowly
- Add electrolytes (salt, potassium, magnesium)

🧘 **Quick Stretch Examples:**
- Calf cramp → pull toes toward you
- Thigh cramp → gentle quad stretch
- Foot cramp → roll foot on a bottle or ball

💊 **Possible Causes:**
- Dehydration
- Low magnesium / potassium
- Muscle fatigue
- Poor warm-up

🏃 **Prevention:**
- Warm up before workouts
- Stay hydrated daily
- Eat magnesium-rich foods (banana, nuts, spinach)

⚠️ If cramps are frequent or severe, consult a healthcare professional.`,
    tr: `🦵 **Kas Krampı Rehberi**

⚡ **Hemen Yapılacaklar:**
- Aktiviteyi hemen durdur
- Etkilenen kası nazikçe germe yap
- Bölgeyi yavaşça masajla
- Sıcak uygula (iltihaplıysa soğuk)

💧 **Sıvı Alımı:**
- Suyu yavaş yavaş iç
- Elektrolit ekle (tuz, potasyum, magnezyum)

🧘 **Hızlı Germe Örnekleri:**
- Baldır krampı → parmaklarını kendine doğru çek
- Uyluk krampı → hafif quad germesi
- Ayak krampı → ayağını bir şişe ya da top üzerinde yuvarla

💊 **Olası Nedenler:**
- Susuz kalma
- Düşük magnezyum / potasyum
- Kas yorgunluğu
- Yetersiz ısınma

🏃 **Önleme:**
- Antrenman öncesi ısın
- Her gün yeterince su iç
- Magnezyum açısından zengin besinler tüket (muz, kuruyemiş, ıspanak)

⚠️ Kramplar sık veya şiddetliyse bir sağlık uzmanına danış.`
  },

  plank: (userProfile, phaseInfo) => ({
    en: `🏋️ **Plank Tips:**

✅ Correct Form:
- Elbows aligned with shoulders
- Flat back (no arching or rounding)
- Hips down, body straight line
- Neck neutral
- Core engaged

⏱️ Target: ${
      userProfile?.gender === 'Female' && phaseInfo
        ? `${phaseInfo.intensity === 'High' ? '45-60' : phaseInfo.intensity === 'Medium' ? '30-45' : '15-30'} seconds during ${phaseInfo.phase}`
        : '30-60 seconds'
    }

❌ Mistakes:
- Hips too high
- Sagging lower back
- Holding breath`,
    tr: `🏋️ **Plank İpuçları:**

✅ Doğru Form:
- Dirsekler omuzlarla hizalı
- Sırt düz (kamburlaşma veya çökme olmasın)
- Kalça aşağıda, vücut düz bir hat
- Boyun nötr
- Karın kasları sıkı

⏱️ Hedef: ${
      userProfile?.gender === 'Female' && phaseInfo
        ? `${phaseInfo.phase} döneminde ${phaseInfo.intensity === 'High' ? '45-60' : phaseInfo.intensity === 'Medium' ? '30-45' : '15-30'} saniye`
        : '30-60 saniye'
    }

❌ Hatalar:
- Kalça çok yüksek
- Bel çökmesi
- Nefesi tutmak`
  }),

  squat: {
    en: `🦵 **Squat Tips:**

✅ Technique:
- Feet shoulder-width apart
- Knees not going past toes
- Back straight, chest open
- Weight on heels
- 90-degree depth

💪 Benefits:
- Strong legs & glutes
- Core stability
- Balance improvement

⚠️ Safety:
- Stop if knee pain occurs
- Start bodyweight first`,
    tr: `🦵 **Squat İpuçları:**

✅ Teknik:
- Ayaklar omuz genişliğinde açık
- Dizler parmak uçlarını geçmesin
- Sırt düz, göğüs açık
- Ağırlık topuklarda
- 90 derece derinlik

💪 Faydaları:
- Güçlü bacak ve kalça
- Karın bölgesi stabilitesi
- Denge gelişimi

⚠️ Güvenlik:
- Diz ağrısı olursa dur
- Önce vücut ağırlığıyla başla`
  },

  bicep: {
    en: `💪 **Bicep Curl Tips:**

✅ Form:
- Elbows fixed at sides
- Only forearms move
- Slow controlled motion

🎯 Muscles:
- Biceps
- Forearms

📊 Sets:
- Beginner: 3x10-12
- Advanced: 4x8-10`,
    tr: `💪 **Biseps Curl İpuçları:**

✅ Form:
- Dirsekler yanlarda sabit
- Sadece ön kollar hareket etsin
- Yavaş ve kontrollü hareket

🎯 Çalışan Kaslar:
- Biseps
- Ön kollar

📊 Setler:
- Başlangıç: 3x10-12
- İleri seviye: 4x8-10`
  },

  cycleNotFemale: {
    en: 'Menstrual cycle info is only available for female users.',
    tr: 'Adet döngüsü bilgisi sadece kadın kullanıcılar için mevcuttur.'
  },

  cycle: (userProfile, phaseInfo) => ({
    en: `🌸 **Menstrual Cycle Training**

📅 ${phaseInfo?.phase} (Day ${userProfile.cycleDay}/28)

💡 Adjust training, don't stop it.

⚡ High energy phases → heavy workouts  
🌙 Low energy phases → light workouts + yoga

💊 If cramps:
- Heat
- Light movement
- Magnesium

Listen to your body 💗`,
    tr: `🌸 **Adet Döngüsü Antrenmanı**

📅 ${phaseInfo?.phase} (${userProfile.cycleDay}. gün/28)

💡 Antrenmanı bırakma, ona göre ayarla.

⚡ Yüksek enerji dönemleri → ağır antrenmanlar
🌙 Düşük enerji dönemleri → hafif antrenman + yoga

💊 Kramp varsa:
- Sıcak uygula
- Hafif hareket
- Magnezyum

Vücudunu dinle 💗`
  }),

  nutrition: (userProfile, phaseInfo) => ({
    en: `🍽️ **Nutrition Guide**

🏋️ Pre-workout:
- Banana + peanut butter
- Oats
- Yogurt

💪 Post-workout:
- Chicken + rice
- Eggs + toast
- Protein shake

💧 Water:
- 2–3L daily

${
  userProfile?.gender === 'Female' && phaseInfo
    ? `🌸 Cycle-based nutrition:
- Follicular → more carbs
- Luteal → more protein & fats`
    : ''
}

⚠️ General guidance only`,
    tr: `🍽️ **Beslenme Rehberi**

🏋️ Antrenman öncesi:
- Muz + fıstık ezmesi
- Yulaf
- Yoğurt

💪 Antrenman sonrası:
- Tavuk + pilav
- Yumurta + tost
- Protein shake

💧 Su:
- Günde 2-3L

${
  userProfile?.gender === 'Female' && phaseInfo
    ? `🌸 Döngüye göre beslenme:
- Foliküler → daha fazla karbonhidrat
- Luteal → daha fazla protein ve yağ`
    : ''
}

⚠️ Sadece genel bir rehberdir`
  }),

  form: {
    en: `🎯 **Exercise Form Guide**

1. Warm up first
2. Slow controlled movement
3. Full range of motion
4. Breathe properly
5. Core always active

📹 Tip: record yourself to check form

❌ Avoid:
- Momentum
- Holding breath
- Fast sloppy reps`,
    tr: `🎯 **Egzersiz Form Rehberi**

1. Önce ısın
2. Yavaş ve kontrollü hareket et
3. Tam hareket açıklığı kullan
4. Doğru nefes al
5. Karın kaslarını her zaman aktif tut

📹 İpucu: formunu kontrol etmek için kendini kaydet

❌ Kaçın:
- Momentum kullanmaktan
- Nefesini tutmaktan
- Hızlı ve düzensiz tekrarlardan`
  },

  motivation: (userProfile, phaseInfo) => ({
    en: `💪 **Keep Going!**

Small steps still count.

${
  userProfile?.gender === 'Female' && phaseInfo
    ? `🌸 Your ${phaseInfo.phase} energy is ${phaseInfo.energyLevel}`
    : ''
}

🔥 Progress is not linear.

Even 5 minutes > nothing.

You've got this 💪`,
    tr: `💪 **Devam Et!**

Küçük adımlar da sayılır.

${
  userProfile?.gender === 'Female' && phaseInfo
    ? `🌸 ${phaseInfo.phase} döneminde enerji seviyen ${phaseInfo.energyLevel}`
    : ''
}

🔥 İlerleme her zaman doğrusal olmaz.

5 dakika bile hiç yoktan iyidir.

Başarabilirsin 💪`
  }),

  greeting: (userProfile) => ({
    en: `👋 Hi! I'm your AI Fitness Coach

I can help you with:
- Exercises
- Nutrition
- Form correction
- Motivation
${userProfile?.gender === 'Female' ? '- Cycle training' : ''}

Ask me anything 💪`,
    tr: `👋 Merhaba! Ben senin AI Fitness Koçun'um

Sana şu konularda yardımcı olabilirim:
- Egzersizler
- Beslenme
- Form düzeltme
- Motivasyon
${userProfile?.gender === 'Female' ? '- Döngü antrenmanı' : ''}

Bana istediğini sorabilirsin 💪`
  }),

  fallback: (userMessage) => ({
    en: `🤔 I didn't fully understand "${userMessage}"

💡 Try asking:
- "What should I do when I have cramps?"
- "How do I do a plank?"
- "What should I eat after workout?"
- "How do I fix my squat form?"

If you want, I can still help — just be more specific 💪`,
    tr: `🤔 "${userMessage}" mesajını tam olarak anlayamadım

💡 Şunları sorabilirsin:
- "Krampım olursa ne yapmalıyım?"
- "Plank nasıl yapılır?"
- "Antrenman sonrası ne yemeliyim?"
- "Squat formumu nasıl düzeltirim?"

İstersen daha spesifik bir soru sorarsan yardımcı olabilirim 💪`
  })
};

export async function sendMessageToGemini(userMessage, userProfile = null, phaseInfo = null, language = 'en') {

  await new Promise(resolve => setTimeout(resolve, 800));

  const message = userMessage.toLowerCase().trim();

  const hasAny = (arr) => arr.some(word => message.includes(word));
  const pick = (entry) => (typeof entry === 'string' ? entry : entry[language] || entry.en);

  // 🦵 CRAMPS / MUSCLE PAIN
  if (hasAny(['cramp', 'cramps', 'cramping', 'muscle cramp', 'leg cramp', 'calf cramp', 'kramp', 'krampı', 'kas krampı', 'bacak krampı', 'baldır krampı'])) {
    return pick(RESPONSES.cramps);
  }

  // 🏋️ PLANK
  if (hasAny(['plank'])) {
    return pick(RESPONSES.plank(userProfile, phaseInfo));
  }

  // 🦵 SQUAT
  if (hasAny(['squat', 'çömelme'])) {
    return pick(RESPONSES.squat);
  }

  // 💪 BICEP / ARM
  if (hasAny(['bicep', 'arm', 'biseps', 'kol'])) {
    return pick(RESPONSES.bicep);
  }

  // 🌸 CYCLE / PERIOD
  if (hasAny(['cycle', 'menstrual', 'period', 'döngü', 'adet', 'regl'])) {
    if (!userProfile || userProfile.gender !== 'Female') {
      return pick(RESPONSES.cycleNotFemale);
    }
    return pick(RESPONSES.cycle(userProfile, phaseInfo));
  }

  // 🍽️ NUTRITION
  if (hasAny(['nutrition', 'food', 'diet', 'eat', 'beslenme', 'yemek', 'diyet', 'ye'])) {
    return pick(RESPONSES.nutrition(userProfile, phaseInfo));
  }

  // 🎯 FORM
  if (hasAny(['form', 'technique', 'correct', 'teknik', 'doğru'])) {
    return pick(RESPONSES.form);
  }

  // 💪 MOTIVATION
  if (hasAny(['motivation', 'fail', 'hard', 'struggle', 'motivasyon', 'başaramıyorum', 'zor', 'mücadele'])) {
    return pick(RESPONSES.motivation(userProfile, phaseInfo));
  }

  // 👋 GREETING
  if (hasAny(['hello', 'hi', 'hey', 'merhaba', 'selam', 'slm'])) {
    return pick(RESPONSES.greeting(userProfile));
  }

  // ❓ DEFAULT FALLBACK
  return pick(RESPONSES.fallback(userMessage));
}

// 💡 SUGGESTED QUESTIONS
export function getSuggestedQuestions(userProfile, phaseInfo, language = 'en') {
  const suggestions = [];

  const t = {
    duringPhase: language === 'tr' ? `${phaseInfo?.phase} döneminde ne yapmalıyım?` : `What should I do during ${phaseInfo?.phase}?`,
    workoutWithCramps: language === 'tr' ? 'Krampım varken antrenman yapabilir miyim?' : 'Can I workout with cramps?',
    buildMuscle: language === 'tr' ? 'Nasıl kas yaparım?' : 'How do I build muscle?',
    bestTime: language === 'tr' ? 'Antrenman için en iyi zaman ne?' : 'Best time to workout?',
    squatCorrectly: language === 'tr' ? 'Squat\'ı nasıl doğru yaparım?' : 'How do I squat correctly?',
    bicepCurls: language === 'tr' ? 'Biseps curl nasıl yapılır?' : 'How do I do bicep curls?',
    afterWorkout: language === 'tr' ? 'Antrenman sonrası ne yemeliyim?' : 'What should I eat after workout?',
    improveForm: language === 'tr' ? 'Formumu nasıl geliştiririm?' : 'How do I improve my form?'
  };

  if (userProfile.gender === 'Female' && phaseInfo) {
    suggestions.push(t.duringPhase);
    suggestions.push(t.workoutWithCramps);
  } else {
    suggestions.push(t.buildMuscle);
    suggestions.push(t.bestTime);
  }

  if (userProfile.targetMuscles.includes('Legs')) {
    suggestions.push(t.squatCorrectly);
  }

  if (userProfile.targetMuscles.includes('Arms')) {
    suggestions.push(t.bicepCurls);
  }

  suggestions.push(t.afterWorkout);
  suggestions.push(t.improveForm);

  return suggestions;
}

// 🔧 MOCK CONFIG
export function isGeminiConfigured() {
  return true;
}
