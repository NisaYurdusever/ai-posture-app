import { calculateAngle3D, KEYPOINT_NAMES } from './poseDetection';
import { translations } from '../i18n/translations';

/**
 * Egzersize özel form analizi
 * @param {string} exerciseId - Egzersiz ID'si
 * @param {Array} keypoints - Tespit edilen keypoint'ler
 * @param {string} fitnessLevel
 * @param {string} language - 'en' | 'tr' (YENİ - varsayılan 'en')
 * @returns {Object} { feedback, speech, type, isCorrect }
 *
 * NOT (kısaltılmış sesli geri bildirim): `feedback` alanı ekranda gösterilen
 * tam açıklama metni. `speech` alanı ise sadece sesli okuma (speechSynthesis)
 * için eklenen KISA versiyon - kullanıcılardan "İngilizce sesli uyarı çok
 * uzun ve kulak tırmalayıcı" geri bildirimi geldiği için eklendi.
 * WorkoutScreen artık speakFeedback çağrısında `speech` alanını kullanıyor
 * (yoksa `feedback`'e düşüyor).
 *
 * YENİ (Türkçe dil desteği): Bu dosya bir React bileşeni değil, bu yüzden
 * useLanguage() hook'unu KULLANAMIYOR. Bunun yerine WorkoutScreen.jsx
 * (useLanguage()'dan aldığı language'ı) bu fonksiyonlara bir parametre
 * olarak geçiriyor, ve buradaki msg() yardımcı fonksiyonu translations.js
 * içindeki `exerciseFeedback` kataloğundan doğrudan okuyor. ANALİZ MANTIĞI
 * (açı hesaplamaları, eşik değerleri, sakatlanma kontrolleri) HİÇ
 * DEĞİŞMEDİ - sadece döndürülen metinler artık dile göre seçiliyor.
 */

// Katalogdan bir mesaj çiftini (feedback+speech) okuyup type/isCorrect ile
// birleştiren yardımcı. Türkçe'de eksik bir anahtar varsa İngilizce'ye düşer.
function msg(category, id, type, isCorrect, language) {
  const dict =
    translations[language]?.exerciseFeedback?.[category] ||
    translations.en.exerciseFeedback[category];
  const fallbackDict = translations.en.exerciseFeedback[category];

  const feedback = dict?.[`${id}Feedback`] ?? fallbackDict?.[`${id}Feedback`] ?? '';
  const speech = dict?.[`${id}Speech`] ?? fallbackDict?.[`${id}Speech`] ?? feedback;

  return { feedback, speech, type, isCorrect };
}

function commonMsg(id, type, isCorrect, language) {
  const dict = translations[language]?.exerciseFeedback?.common || translations.en.exerciseFeedback.common;
  const fallbackDict = translations.en.exerciseFeedback.common;
  const feedback = dict[`${id}Feedback`] ?? fallbackDict[`${id}Feedback`];
  const speech = dict[`${id}Speech`] ?? fallbackDict[`${id}Speech`];
  return { feedback, speech, type, isCorrect };
}

export function analyzeExerciseForm(exerciseId, keypoints, fitnessLevel = 'beginner', language = 'en') {
  const minConfidence = 0.3;
  const validKeypoints = keypoints.filter(kp => kp.score > minConfidence);

  if (validKeypoints.length < 10) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  switch (exerciseId) {
    case 'plank':
      return analyzePlankAdvanced(keypoints, language);
    case 'squat':
      return analyzeSquat(keypoints, fitnessLevel, language);
    case 'bicep-curl':
      return analyzeBicepCurl(keypoints, fitnessLevel, language);
    case 'push-up':
      return analyzePushUp(keypoints, fitnessLevel, language);
    case 'lunge':
      return analyzeLunge(keypoints, fitnessLevel, language);
    case 'shoulder-press':
      return analyzeShoulderPress(keypoints, fitnessLevel, language);
    case 'sit-up':
      return analyzeSitUp(keypoints, fitnessLevel, language);
    case 'glute-bridge':
      return analyzeGluteBridge(keypoints, fitnessLevel, language);
    case 'jumping-jack':
      return analyzeJumpingJack(keypoints, fitnessLevel, language);
    default:
      return commonMsg('checkForm', 'neutral', true, language);
  }
}

/**
 * Kullanıcı kameraya sağ veya sol tarafını dönmüş olabilir (ya da tam karşıdan
 * durabilir). Hangi tarafın keypoint'leri daha güvenilirse (görünürse) o
 * tarafı kullanıyoruz, böylece "sadece sol taraf" varsayımı kaldırılmış oluyor.
 */
function pickSide(keypoints, jointNames) {
  const leftScore = jointNames.reduce(
    (sum, name) => sum + keypoints[KEYPOINT_NAMES[`LEFT_${name}`]].score, 0
  );
  const rightScore = jointNames.reduce(
    (sum, name) => sum + keypoints[KEYPOINT_NAMES[`RIGHT_${name}`]].score, 0
  );

  const prefix = rightScore > leftScore ? 'RIGHT' : 'LEFT';
  const joints = {};
  jointNames.forEach(name => {
    joints[name.toLowerCase()] = keypoints[KEYPOINT_NAMES[`${prefix}_${name}`]];
  });
  return joints;
}

/**
 * Fitness seviyesine göre ekstra tolerans (derece) döndürür.
 * ÖNEMLİ TASARIM KARARI: 'advanced' seviyesi = orijinal katı/profesyonel
 * eşiklerin BİREBİR AYNISI (0 ekstra tolerans) - yani bu sistemi eklemek
 * gelişmiş kullanıcılar için hiçbir şeyi değiştirmiyor. Sadece beginner/
 * intermediate için "ne kadar derine inmen/kolun ne kadar bükülmesi
 * gerekiyor" gibi EFOR/ESNEKLİK gerektiren eşiklere ekstra pay veriyor.
 * Sakatlanmayı önleyen kontroller (diz parmak ucunu geçmesin, dirsek
 * sabit dursun, plank'ta kalça/baş pozisyonu) bu toleranstan hiç
 * etkilenmiyor - herkes için aynı ve katı kalıyor.
 */
function getLevelLeniency(fitnessLevel) {
  switch (fitnessLevel) {
    case 'advanced': return 0;
    case 'intermediate': return 8;
    case 'beginner':
    default: return 16;
  }
}
function analyzePlankAdvanced(keypoints, language) {
  const { shoulder, hip, ankle } = pickSide(keypoints, ['SHOULDER', 'HIP', 'ANKLE']);
  const nose = keypoints[KEYPOINT_NAMES.NOSE];

  if (shoulder.score < 0.3 || hip.score < 0.3 || ankle.score < 0.3 || nose.score < 0.3) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const bodyLength = Math.sqrt(
    Math.pow(shoulder.x - ankle.x, 2) + Math.pow(shoulder.y - ankle.y, 2)
  );

  // Omuz-ayak çizgisinin denklemi: ax + by + c = 0
  const a = ankle.y - shoulder.y;
  const b = shoulder.x - ankle.x;
  const c = ankle.x * shoulder.y - shoulder.x * ankle.y;

  const hipDeviation = Math.abs(a * hip.x + b * hip.y + c) /
                       Math.sqrt(a * a + b * b) / bodyLength;

  const HIP_THRESHOLD = 0.025;

  const headHeightDiff = (nose.y - shoulder.y) / bodyLength;
  const HEAD_UP_THRESHOLD = 0.035;
  const HEAD_DOWN_THRESHOLD = 0.14;

  const bodyAngle = calculateAngle3D(shoulder, hip, ankle);
  const ANGLE_THRESHOLD = 30;

  if (hipDeviation > HIP_THRESHOLD && hip.y < shoulder.y - 20) {
    return msg('plank', 'hipsHigh', 'error', false, language);
  }

  if (hipDeviation > HIP_THRESHOLD && hip.y > shoulder.y + 20) {
    return msg('plank', 'hipsLow', 'error', false, language);
  }

  if (headHeightDiff < -HEAD_UP_THRESHOLD) {
    return msg('plank', 'neckTense', 'error', false, language);
  }

  if (headHeightDiff > HEAD_DOWN_THRESHOLD) {
    return msg('plank', 'headLow', 'warning', false, language);
  }

  if (Math.abs(180 - bodyAngle) > ANGLE_THRESHOLD) {
    return msg('plank', 'getIntoPosition', 'warning', false, language);
  }

  if (hipDeviation > HIP_THRESHOLD * 0.7) {
    return msg('plank', 'hipsDeviated', 'warning', false, language);
  }

  return msg('plank', 'great', 'good', true, language);
}

/**
 * Squat analizi
 */
function analyzeSquat(keypoints, fitnessLevel, language) {
  const { hip, knee, ankle, shoulder } = pickSide(keypoints, ['HIP', 'KNEE', 'ANKLE', 'SHOULDER']);

  if (hip.score < 0.3 || knee.score < 0.3 || ankle.score < 0.3) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const kneeAngle = calculateAngle3D(hip, knee, ankle);
  const backAngle = calculateAngle3D(shoulder, hip, knee);
  const leniency = getLevelLeniency(fitnessLevel);

  // Baldır uzunluğuna (diz-ayak bileği) göre normalize edilmiş eşik.
  // Eskiden sabit 50px'ti; bu, kameraya yakın/uzak durunca anlamsız oluyordu.
  // Sakatlanma riski taşıyan bir kontrol olduğu için seviyeye göre gevşemiyor.
  const shinLength = Math.sqrt(
    Math.pow(knee.x - ankle.x, 2) + Math.pow(knee.y - ankle.y, 2)
  );
  const kneeOverToe = (knee.x - ankle.x) > shinLength * 0.35;

  if (kneeOverToe) {
    return msg('squat', 'kneeOverToe', 'error', false, language);
  }

  // "İyi squat" derinlik aralığı, profesyonel hedef olan 90 derece etrafında
  // sabit kalıyor ama yeni başlayanlar için üst sınır (o kadar derine
  // inememe payı) genişliyor - hareketi "squat" olmaktan çıkarmadan.
  const goodMin = 80 - leniency * 0.5;
  const goodMax = 100 + leniency;

  if (kneeAngle >= goodMin && kneeAngle <= goodMax) {
    if (backAngle > 150) {
      return msg('squat', 'great', 'good', true, language);
    } else {
      return msg('squat', 'keepBackStraight', 'warning', false, language);
    }
  } else if (kneeAngle > goodMax && kneeAngle < 140) {
    return msg('squat', 'goDeeper', 'warning', false, language);
  } else if (kneeAngle >= 140) {
    return msg('squat', 'getIntoPosition', 'neutral', false, language);
  } else {
    return msg('squat', 'tooDeep', 'warning', false, language);
  }
}

/**
 * Bicep Curl analizi
 */
function analyzeBicepCurl(keypoints, fitnessLevel, language) {
  const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);

  if (shoulder.score < 0.25 || elbow.score < 0.25 || wrist.score < 0.25) {
    return commonMsg('showArm', 'warning', false, language);
  }

  const elbowAngle = calculateAngle3D(shoulder, elbow, wrist);
  const leniency = getLevelLeniency(fitnessLevel);

  // Dirsek sabitliği, üst kol (omuz-dirsek) uzunluğuna göre normalize edildi.
  // Sakatlanma/hile (momentum kullanma) kontrolü olduğu için sabit kalıyor.
  const upperArmLength = Math.sqrt(
    Math.pow(elbow.x - shoulder.x, 2) + Math.pow(elbow.y - shoulder.y, 2)
  );
  const elbowStable = Math.abs(elbow.x - shoulder.x) < upperArmLength * 0.6;

  if (!elbowStable) {
    return msg('bicepCurl', 'elbowMoving', 'error', false, language);
  }

  // Tam kıvrım hedefi <45 derece - yeni başlayanlar için pay tanınıyor
  const fullCurlThreshold = 45 + leniency;

  if (elbowAngle < fullCurlThreshold) {
    return msg('bicepCurl', 'great', 'good', true, language);
  } else if (elbowAngle > 150) {
    return msg('bicepCurl', 'nowLiftUp', 'good', true, language);
  } else if (elbowAngle >= fullCurlThreshold && elbowAngle <= 90) {
    return msg('bicepCurl', 'keepGoing', 'neutral', true, language);
  } else {
    return msg('bicepCurl', 'lowerSlowly', 'neutral', true, language);
  }
}

/**
 * Push-up analizi
 */
function analyzePushUp(keypoints, fitnessLevel, language) {
  const { shoulder, elbow, wrist, hip, ankle } = pickSide(
    keypoints, ['SHOULDER', 'ELBOW', 'WRIST', 'HIP', 'ANKLE']
  );

  if (shoulder.score < 0.25 || elbow.score < 0.25 || wrist.score < 0.25 || hip.score < 0.25 || ankle.score < 0.25) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const elbowAngle = calculateAngle3D(shoulder, elbow, wrist);
  const bodyAngle = calculateAngle3D(shoulder, hip, ankle);
  const leniency = getLevelLeniency(fitnessLevel);

  // Vücut hattının düz olması sakatlanmayı önleyen bir kontrol - herkes için sabit.
  if (Math.abs(180 - bodyAngle) > 20) {
    return msg('pushUp', 'bodyLine', 'error', false, language);
  }

  // Tam derinlik hedefi <=90 derece - yeni başlayanlar için pay tanınıyor
  const depthThreshold = 90 + leniency;

  if (elbowAngle <= depthThreshold) {
    return msg('pushUp', 'greatDepth', 'good', true, language);
  } else if (elbowAngle > 150) {
    return msg('pushUp', 'goodExtension', 'good', true, language);
  } else {
    return msg('pushUp', 'keepGoing', 'neutral', true, language);
  }
}

/**
 * Lunge analizi
 */
function analyzeLunge(keypoints, fitnessLevel, language) {
  const { hip, knee, ankle, shoulder } = pickSide(keypoints, ['HIP', 'KNEE', 'ANKLE', 'SHOULDER']);

  if (hip.score < 0.3 || knee.score < 0.3 || ankle.score < 0.3) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const kneeAngle = calculateAngle3D(hip, knee, ankle);
  const torsoAngle = calculateAngle3D(shoulder, hip, knee);
  const leniency = getLevelLeniency(fitnessLevel);

  // Diz-parmak ucu kontrolü sakatlanma riski taşıyor - herkes için sabit.
  const shinLength = Math.sqrt(
    Math.pow(knee.x - ankle.x, 2) + Math.pow(knee.y - ankle.y, 2)
  );
  const kneeOverToe = (knee.x - ankle.x) > shinLength * 0.4;

  if (kneeOverToe) {
    return msg('lunge', 'kneeOverToe', 'error', false, language);
  }

  const goodMin = 80 - leniency * 0.5;
  const goodMax = 100 + leniency;

  if (kneeAngle >= goodMin && kneeAngle <= goodMax) {
    if (torsoAngle > 150) {
      return msg('lunge', 'great', 'good', true, language);
    } else {
      return msg('lunge', 'stayUpright', 'warning', false, language);
    }
  } else if (kneeAngle > goodMax && kneeAngle < 140) {
    return msg('lunge', 'lowerMore', 'warning', false, language);
  } else if (kneeAngle >= 140) {
    return msg('lunge', 'getIntoPosition', 'neutral', false, language);
  } else {
    return msg('lunge', 'tooDeep', 'warning', false, language);
  }
}

/**
 * Shoulder Press analizi
 */
function analyzeShoulderPress(keypoints, fitnessLevel, language) {
  const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);

  if (shoulder.score < 0.25 || elbow.score < 0.25 || wrist.score < 0.25) {
    return commonMsg('showArm', 'warning', false, language);
  }

  const elbowAngle = calculateAngle3D(shoulder, elbow, wrist);
  const isOverhead = wrist.y < shoulder.y - 20; // Ekranda y küçüldükçe yukarı demek
  const leniency = getLevelLeniency(fitnessLevel);

  // Tam açılım hedefi >150 derece - yeni başlayanlar için pay tanınıyor
  // (omuz esnekliği kısıtlıysa tam kilitlenme zor olabilir)
  const fullExtensionThreshold = 150 - leniency;

  if (elbowAngle > fullExtensionThreshold) {
    if (isOverhead) {
      return msg('shoulderPress', 'greatOverhead', 'good', true, language);
    } else {
      return msg('shoulderPress', 'fullyOverhead', 'warning', false, language);
    }
  } else if (elbowAngle >= 90) {
    return msg('shoulderPress', 'keepPressing', 'neutral', true, language);
  } else {
    return msg('shoulderPress', 'startPosition', 'neutral', true, language);
  }
}

/**
 * Sit-up analizi
 */
function analyzeSitUp(keypoints, fitnessLevel, language) {
  const { shoulder, hip, knee } = pickSide(keypoints, ['SHOULDER', 'HIP', 'KNEE']);

  if (shoulder.score < 0.25 || hip.score < 0.25 || knee.score < 0.25) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const angle = calculateAngle3D(shoulder, hip, knee);
  const leniency = getLevelLeniency(fitnessLevel);

  // Tam kıvrım hedefi <100 derece - yeni başlayanlar (zayıf karın kasları
  // ya da sırt esnekliği) için pay tanınıyor
  const goodThreshold = 100 + leniency;

  if (angle < goodThreshold) {
    return msg('sitUp', 'greatCrunch', 'good', true, language);
  } else if (angle < 150) {
    return msg('sitUp', 'keepCurling', 'neutral', true, language);
  } else {
    return msg('sitUp', 'useAbs', 'neutral', true, language);
  }
}

/**
 * Glute Bridge analizi
 */
function analyzeGluteBridge(keypoints, fitnessLevel, language) {
  const { shoulder, hip, knee } = pickSide(keypoints, ['SHOULDER', 'HIP', 'KNEE']);

  if (shoulder.score < 0.25 || hip.score < 0.25 || knee.score < 0.25) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const angle = calculateAngle3D(shoulder, hip, knee);
  const leniency = getLevelLeniency(fitnessLevel);

  // Tam kalça açılımı hedefi >160 derece - yeni başlayanlar için pay tanınıyor
  const goodThreshold = 160 - leniency;
  const midThreshold = 130 - leniency * 0.5;

  if (angle > goodThreshold) {
    return msg('gluteBridge', 'great', 'good', true, language);
  } else if (angle > midThreshold) {
    return msg('gluteBridge', 'liftHigher', 'neutral', true, language);
  } else {
    return msg('gluteBridge', 'pushThroughHeels', 'neutral', true, language);
  }
}

/**
 * Jumping Jack analizi
 * Tek taraf yeterli olmadığı için (kollar ve bacaklar simetrik hareket eder)
 * pickSide kullanmıyoruz, her iki tarafı birden okuyoruz.
 */
function analyzeJumpingJack(keypoints, fitnessLevel, language) {
  const leftWrist = keypoints[KEYPOINT_NAMES.LEFT_WRIST];
  const rightWrist = keypoints[KEYPOINT_NAMES.RIGHT_WRIST];
  const leftShoulder = keypoints[KEYPOINT_NAMES.LEFT_SHOULDER];
  const rightShoulder = keypoints[KEYPOINT_NAMES.RIGHT_SHOULDER];
  const leftAnkle = keypoints[KEYPOINT_NAMES.LEFT_ANKLE];
  const rightAnkle = keypoints[KEYPOINT_NAMES.RIGHT_ANKLE];
  const leftHip = keypoints[KEYPOINT_NAMES.LEFT_HIP];
  const rightHip = keypoints[KEYPOINT_NAMES.RIGHT_HIP];

  const minScore = Math.min(
    leftWrist.score, rightWrist.score, leftShoulder.score, rightShoulder.score,
    leftAnkle.score, rightAnkle.score, leftHip.score, rightHip.score
  );

  if (minScore < 0.25) {
    return commonMsg('stayInFrame', 'warning', false, language);
  }

  const { armsUp, legsApart } = getJumpingJackPose(
    leftWrist, rightWrist, leftShoulder, rightShoulder, leftAnkle, rightAnkle, leftHip, rightHip, fitnessLevel
  );

  if (armsUp && legsApart) {
    return msg('jumpingJack', 'great', 'good', true, language);
  } else if (!armsUp && !legsApart) {
    return msg('jumpingJack', 'ready', 'neutral', true, language);
  } else {
    return msg('jumpingJack', 'raiseArmsSpreadLegs', 'warning', false, language);
  }
}

function getJumpingJackPose(leftWrist, rightWrist, leftShoulder, rightShoulder, leftAnkle, rightAnkle, leftHip, rightHip, fitnessLevel) {
  const leniency = getLevelLeniency(fitnessLevel);
  const hipWidth = Math.hypot(leftHip.x - rightHip.x, leftHip.y - rightHip.y);
  const ankleDistance = Math.hypot(leftAnkle.x - rightAnkle.x, leftAnkle.y - rightAnkle.y);

  // Kollar tam kafanın üstüne çıkmasa bile (omuz esnekliği kısıtlıysa)
  // yeni başlayanlar için biraz daha az yükseklik yeterli sayılıyor
  const armsUp = leftWrist.y < leftShoulder.y - (20 + leniency) && rightWrist.y < rightShoulder.y - (20 + leniency);
  // Bacak açıklığı çarpanı, yeni başlayanlar için biraz düşürülüyor (1.8 -> 1.8'e kadar 0.3 azalma)
  const legSpreadMultiplier = 1.8 - (leniency / 16) * 0.3;
  const legsApart = ankleDistance > hipWidth * legSpreadMultiplier;

  return { armsUp, legsApart };
}

/**
 * Test/kalibrasyon modu için: analiz mantığına dokunmadan, ilgili
 * egzersizin ham açı değerlerini döndürür. WorkoutScreen'deki debug
 * paneli bunu gösteriyor, böylece "çalışmıyor" yerine gerçek sayılarla
 * eşik değerlerini (threshold) ayarlayabiliyoruz.
 * NOT: Bu panel sadece geliştirici/debug amaçlı olduğu için etiketleri
 * ("body angle" vb.) bilinçli olarak çevrilmedi.
 */
export function getDebugAngles(exerciseId, keypoints) {
  try {
    switch (exerciseId) {
      case 'plank': {
        const { shoulder, hip, ankle } = pickSide(keypoints, ['SHOULDER', 'HIP', 'ANKLE']);
        return { 'body angle': Math.round(calculateAngle3D(shoulder, hip, ankle)) };
      }
      case 'squat':
      case 'lunge': {
        const { hip, knee, ankle } = pickSide(keypoints, ['HIP', 'KNEE', 'ANKLE']);
        return { 'knee angle': Math.round(calculateAngle3D(hip, knee, ankle)) };
      }
      case 'bicep-curl':
      case 'push-up':
      case 'shoulder-press': {
        const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);
        return { 'elbow angle': Math.round(calculateAngle3D(shoulder, elbow, wrist)) };
      }
      case 'sit-up':
      case 'glute-bridge': {
        const { shoulder, hip, knee } = pickSide(keypoints, ['SHOULDER', 'HIP', 'KNEE']);
        return { 'hip angle': Math.round(calculateAngle3D(shoulder, hip, knee)) };
      }
      case 'jumping-jack': {
        const leftWrist = keypoints[KEYPOINT_NAMES.LEFT_WRIST];
        const rightWrist = keypoints[KEYPOINT_NAMES.RIGHT_WRIST];
        const leftShoulder = keypoints[KEYPOINT_NAMES.LEFT_SHOULDER];
        const rightShoulder = keypoints[KEYPOINT_NAMES.RIGHT_SHOULDER];
        const leftAnkle = keypoints[KEYPOINT_NAMES.LEFT_ANKLE];
        const rightAnkle = keypoints[KEYPOINT_NAMES.RIGHT_ANKLE];
        const leftHip = keypoints[KEYPOINT_NAMES.LEFT_HIP];
        const rightHip = keypoints[KEYPOINT_NAMES.RIGHT_HIP];
        const { armsUp, legsApart } = getJumpingJackPose(
          leftWrist, rightWrist, leftShoulder, rightShoulder, leftAnkle, rightAnkle, leftHip, rightHip
        );
        return { 'arms up': armsUp ? 'yes' : 'no', 'legs apart': legsApart ? 'yes' : 'no' };
      }
      default:
        return {};
    }
  } catch {
    return {};
  }
}

/**
 * Rep sayacı
 * Kamera titremesi (jitter) yüzünden açı eşiğin etrafında salınırsa,
 * ardışık "tamamlandı" tetiklenmelerini MIN_REP_INTERVAL_MS ile
 * engelliyoruz - aksi halde saniyede onlarca kez tetiklenip hem sayaç
 * çılgına dönüyor hem de her tetiklemede çağrılan sesli geri bildirim
 * (speechSynthesis.cancel()+speak() art arda) sekmeyi dondurabiliyor.
 *
 * NOT: Bu fonksiyon herhangi bir metin döndürmüyor (sadece repCompleted/
 * newState), bu yüzden dil parametresine ihtiyacı yok - DEĞİŞMEDİ.
 */
const MIN_REP_INTERVAL_MS = 400;

export function detectRepCompletion(exerciseId, keypoints, prevState = { phase: 'down', angle: 180, lastRepAt: 0 }, fitnessLevel = 'beginner') {
  const now = Date.now();
  const lastRepAt = prevState.lastRepAt || 0;
  const leniency = getLevelLeniency(fitnessLevel);

  // Basit açı-eşik state machine'i - çoğu egzersiz için ortak desen.
  // downTest: "aşağı/başlangıç" fazına geçiş şartı, upTest: "yukarı/tamamlandı" şartı.
  function angleStateMachine(angle, downTest, upTest, downPhase, upPhase) {
    if (prevState.phase === downPhase && downTest(angle)) {
      return { repCompleted: false, newState: { phase: upPhase, angle, lastRepAt } };
    }
    if (prevState.phase === upPhase && upTest(angle)) {
      if (now - lastRepAt < MIN_REP_INTERVAL_MS) {
        return { repCompleted: false, newState: { phase: downPhase, angle, lastRepAt } };
      }
      return { repCompleted: true, newState: { phase: downPhase, angle, lastRepAt: now } };
    }
    return { repCompleted: false, newState: { phase: prevState.phase, angle, lastRepAt } };
  }

  if (exerciseId === 'bicep-curl') {
    const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);
    if (shoulder.score < 0.3 || elbow.score < 0.3 || wrist.score < 0.3) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(shoulder, elbow, wrist);
    // down = kol düz (>140), up = kıvrılmış (<50, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a < 50 + leniency, (a) => a > 140, 'down', 'up');
  }

  if (exerciseId === 'squat') {
    const { hip, knee, ankle } = pickSide(keypoints, ['HIP', 'KNEE', 'ANKLE']);
    if (hip.score < 0.3 || knee.score < 0.3 || ankle.score < 0.3) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(hip, knee, ankle);
    // up = ayakta (>150), down = çömelmiş (<100, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a > 150, (a) => a < 100 + leniency, 'up', 'down');
  }

  if (exerciseId === 'push-up') {
    const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);
    if (shoulder.score < 0.25 || elbow.score < 0.25 || wrist.score < 0.25) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(shoulder, elbow, wrist);
    // up = kollar düz (>150), down = alçalmış (<=90, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a > 150, (a) => a <= 90 + leniency, 'up', 'down');
  }

  if (exerciseId === 'lunge') {
    const { hip, knee, ankle } = pickSide(keypoints, ['HIP', 'KNEE', 'ANKLE']);
    if (hip.score < 0.3 || knee.score < 0.3 || ankle.score < 0.3) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(hip, knee, ankle);
    return angleStateMachine(angle, (a) => a > 150, (a) => a < 100 + leniency, 'up', 'down');
  }

  if (exerciseId === 'shoulder-press') {
    const { shoulder, elbow, wrist } = pickSide(keypoints, ['SHOULDER', 'ELBOW', 'WRIST']);
    if (shoulder.score < 0.25 || elbow.score < 0.25 || wrist.score < 0.25) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(shoulder, elbow, wrist);
    // down = dirsekler bükülü/omuz hizası (<90), up = tam açık overhead (>150, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a > 150 - leniency, (a) => a < 90, 'up', 'down');
  }

  if (exerciseId === 'sit-up') {
    const { shoulder, hip, knee } = pickSide(keypoints, ['SHOULDER', 'HIP', 'KNEE']);
    if (shoulder.score < 0.25 || hip.score < 0.25 || knee.score < 0.25) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(shoulder, hip, knee);
    // down = sırtüstü düz (>150), up = kıvrılmış (<100, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a < 100 + leniency, (a) => a > 150, 'down', 'up');
  }

  if (exerciseId === 'glute-bridge') {
    const { shoulder, hip, knee } = pickSide(keypoints, ['SHOULDER', 'HIP', 'KNEE']);
    if (shoulder.score < 0.25 || hip.score < 0.25 || knee.score < 0.25) {
      return { repCompleted: false, newState: prevState };
    }
    const angle = calculateAngle3D(shoulder, hip, knee);
    // down = kalça yerde (<130), up = kalça kaldırılmış/düz hat (>160, beginner'da daha gevşek)
    return angleStateMachine(angle, (a) => a > 160 - leniency, (a) => a < 130, 'up', 'down');
  }

  if (exerciseId === 'jumping-jack') {
    const leftWrist = keypoints[KEYPOINT_NAMES.LEFT_WRIST];
    const rightWrist = keypoints[KEYPOINT_NAMES.RIGHT_WRIST];
    const leftShoulder = keypoints[KEYPOINT_NAMES.LEFT_SHOULDER];
    const rightShoulder = keypoints[KEYPOINT_NAMES.RIGHT_SHOULDER];
    const leftAnkle = keypoints[KEYPOINT_NAMES.LEFT_ANKLE];
    const rightAnkle = keypoints[KEYPOINT_NAMES.RIGHT_ANKLE];
    const leftHip = keypoints[KEYPOINT_NAMES.LEFT_HIP];
    const rightHip = keypoints[KEYPOINT_NAMES.RIGHT_HIP];

    const minScore = Math.min(
      leftWrist.score, rightWrist.score, leftShoulder.score, rightShoulder.score,
      leftAnkle.score, rightAnkle.score, leftHip.score, rightHip.score
    );
    if (minScore < 0.25) {
      return { repCompleted: false, newState: prevState };
    }

    const { armsUp, legsApart } = getJumpingJackPose(
      leftWrist, rightWrist, leftShoulder, rightShoulder, leftAnkle, rightAnkle, leftHip, rightHip, fitnessLevel
    );
    const isOpen = armsUp && legsApart;

    // "closed" (ayakta, kollar yanda) -> "open" (kollar yukarda, bacaklar açık)
    // -> tekrar "closed" olunca bir tekrar tamamlanmış sayılır.
    if (prevState.phase === 'closed' && isOpen) {
      return { repCompleted: false, newState: { phase: 'open', angle: 0, lastRepAt } };
    }
    if (prevState.phase === 'open' && !isOpen) {
      if (now - lastRepAt < MIN_REP_INTERVAL_MS) {
        return { repCompleted: false, newState: { phase: 'closed', angle: 0, lastRepAt } };
      }
      return { repCompleted: true, newState: { phase: 'closed', angle: 0, lastRepAt: now } };
    }
    return { repCompleted: false, newState: { phase: prevState.phase, angle: 0, lastRepAt } };
  }

  return { repCompleted: false, newState: prevState };
}
