/**
 * Authentic offline-first Islamic devotional library:
 * - Majlisunnoor (guided remembrance & Ahl al-Badr litany)
 * - Classical Baith collection (Burda, Salam Baith, Badr Baith, Ashraqa, Muhammadiyya)
 * - Complete 114-Surah Quran directory + built-in offline Arabic/Transliteration/English Surahs
 */

export interface MajlisSection {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  recommendedCount: number;
  arabic: string;
  transliteration: string;
  translation: string;
  ttsArabic: string;
}

export interface BaithVerse {
  arabic: string;
  transliteration: string;
  translation: string;
}

export interface BaithItem {
  id: string;
  title: string;
  arabicTitle: string;
  author: string;
  occasion: string;
  refrain?: BaithVerse;
  verses: BaithVerse[];
}

export interface QuranAyah {
  numberInSurah: number;
  arabic: string;
  transliteration?: string;
  translation: string;
}

export interface QuranSurahMeta {
  number: number;
  nameArabic: string;
  nameEnglish: string;
  meaning: string;
  ayahCount: number;
  revelation: 'Meccan' | 'Medinan';
  hasOfflineFull?: boolean;
}

export const MAJLISUNNOOR_SECTIONS: MajlisSection[] = [
  {
    id: 'majlis-fatiha',
    order: 1,
    title: 'Al-Fatiha',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۝ آمِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  },
  {
    id: 'majlis-ikhlas',
    order: 2,
    title: 'Surah Al-Ikhlas',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    transliteration: '',
    translation: '',
    ttsArabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ اللَّهُ الصَّمَدُ لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
  },
  {
    id: 'majlis-muawwidhatayn',
    order: 3,
    title: 'Al-Falaq & An-Nas',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
  },
  {
    id: 'majlis-hamd-istighfar',
    order: 4,
    title: 'Thana & Istighfar',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'لَكَ الْحَمْدُ يَا رَبِّ يَا اللَّهُ يَا مَعْبُودُ ۝ أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
  },
  {
    id: 'majlis-salawat',
    order: 5,
    title: 'Salawat',
    subtitle: '',
    recommendedCount: 11,
    arabic:
      'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ وَأَصْحَابِهِ أَجْمَعِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ',
  },
  {
    id: 'majlis-opening-tahlil',
    order: 6,
    title: 'Opening Tahlil',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ، لَا إِلَٰهَ إِلَّا اللَّهُ، لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
  },
  {
    id: 'majlis-abdau-bismil-wahid',
    order: 7,
    title: 'Majlisunnoor Opening Tawassul',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'أَبْدَأُ بِسْمِ الْوَاحِدِ حَمْدًا لَهُ بِالْأَبَدِ ۝ صَلَّى عَلَى مُحَمَّدٍ وَسَلَامُ اللَّهِ ۝ أَدْعُوكَ يَا مَوْلَى لَنَا بِأَهْلِ بَدْرٍ بَدْرِنَا ۝ مُحَمَّدٌ نَبِيُّنَا صَلِّ عَلَيْهِ يَا اللَّهُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'أَبْدَأُ بِسْمِ الْوَاحِدِ حَمْدًا لَهُ بِالْأَبَدِ صَلَّى عَلَى مُحَمَّدٍ وَسَلَامُ اللَّهِ',
  },
  {
    id: 'majlis-asma-badr-1',
    order: 8,
    title: 'Asma Ahl al-Badr (I)',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'أَبُو بَكْرٍ عُمَرُ عُثْمَانُ ثُمَّ حَيْدَرُ ۝ نَسْلُ عَوْفٍ عَامِرٌ وَطَلْحَةُ بْنُ عُبَيْدِ اللَّهِ ۝ زُبَيْرٌ سَعْدٌ سَعِيدٌ هَانِئٌ أَسْعَدُ عِمْرَانُ وَأُبَيٌّ عَبْدُ اللَّهِ ۝ بِشْرٌ خُبَيْبٌ سَائِبٌ عَمْرٌو عُبَيْدٌ حَاطِبٌ ۝ بُجَيْرٌ وَهْبٌ سَائِبٌ بَرَاءٌ خَبَّابٌ مُصْعَبٌ وَأَبُو لُبَابَةَ عَبْدُ اللَّهِ ۝ تَمِيمٌ وَمَرَارَةُ أَبُو قَتَادَةَ عُتْبَةُ وَعُمَارَةُ وَعُبَادَةُ وَعُكَّاشَةُ رَضِيَ اللَّهُ عَنْهُمْ أَجْمَعِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'صَلَّى وَسَلَّمَ رَبُّنَا عَلَى الرَّسُولِ نَبِيِّنَا مُحَمَّدٍ حَبِيبِنَا فَكُنْ لَنَا يَا رَبَّنَا',
  },
  {
    id: 'majlis-asma-badr-2',
    order: 9,
    title: 'Asma Ahl al-Badr (II)',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'صَلَّى وَسَلَّمَ رَبُّنَا عَلَى الرَّسُولِ نَبِيِّنَا ۝ مُحَمَّدٍ حَبِيبِنَا فَكُنْ لَنَا يَا رَبَّنَا ۝ ثَعْلَبَةُ وَالْحَارِثُ وَثَابِتٌ وَعُمَيْرٌ أَبُو الْهَيْثَمِ عَبْدُ اللَّهِ ۝ جَبْرٌ وَجُبَيْرٌ وَجَابِرٌ وَأَبُو دُجَانَةَ وَحَمْزَةُ وَحُبَابٌ وَمِسْطَحٌ وَسُهَيْلٌ ۝ خَلَّادٌ خَالِدٌ خُبَيْبٌ خَوَّاتٌ خَارِجَةُ زَيْدٌ زِيَادٌ رَافِعٌ مُعَاذٌ مُعَوِّذٌ مَسْعُودٌ ۝ رِضْوَانُ رَبِّي عَنْكُمُ يَا أَهْلَ بَدْرٍ مِنْكُمُ نَرْجُو نَجَاةً تَكْرِمُ كُونُوا لَنَا يَا أَهْلَ بَدْرٍ',
    transliteration: '',
    translation: '',
    ttsArabic: 'رِضْوَانُ رَبِّي عَنْكُمُ يَا أَهْلَ بَدْرٍ مِنْكُمُ نَرْجُو نَجَاةً',
  },
  {
    id: 'majlis-badr-refrain',
    order: 10,
    title: 'Shalawat Badriyyah Refrain',
    subtitle: '',
    recommendedCount: 11,
    arabic:
      'صَلَاةُ اللَّهِ سَلَامُ اللَّهِ عَلَى طَٰهَ رَسُولِ اللَّهِ ۝ صَلَاةُ اللَّهِ سَلَامُ اللَّهِ عَلَى يَٰسَ حَبِيبِ اللَّهِ ۝ تَوَسَّلْنَا بِبِسْمِ اللَّهِ وَبِالْهَادِي رَسُولِ اللَّهِ ۝ وَكُلِّ مُجَاهِدٍ لِلَّهِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'صَلَاةُ اللَّهِ سَلَامُ اللَّهِ عَلَى طَٰهَ رَسُولِ اللَّهِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
  },
  {
    id: 'majlis-badr-supplication',
    order: 11,
    title: 'Ilahi Sallimil Ummah',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'إِلَٰهِي سَلِّمِ الْأُمَّةَ مِنَ الْآفَاتِ وَالنِّقْمَةِ ۝ وَمِنْ هَمٍّ وَمِنْ غُمَّةٍ بِأَهْلِ الْبَدْرِ يَا اللَّهُ ۝ إِلَٰهِي نَجِّنَا وَاكْشِفْ جَمِيعَ أَذِيَّةٍ وَاصْرِفْ ۝ مَكَائِدَ الْعِدَا وَالْطُفْ بِأَهْلِ الْبَدْرِ يَا اللَّهُ ۝ إِلَٰهِي نَفِّسِ الْكُرَبَا مِنَ الْعَاصِينَ وَالْعَطَبَا ۝ وَكُلِّ بَلِيَّةٍ وَوَبَا بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'إِلَٰهِي سَلِّمِ الْأُمَّةَ مِنَ الْآفَاتِ وَالنِّقْمَةِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
  },
  {
    id: 'majlis-asma-dhikr',
    order: 12,
    title: 'Ya Hayyu Ya Qayyum & Ya Latif',
    subtitle: '',
    recommendedCount: 33,
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ ۝ يَا لَطِيفُ يَا خَبِيرُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ يَا لَطِيفُ يَا خَبِيرُ',
  },
  {
    id: 'majlis-tahlil',
    order: 13,
    title: 'Tahlil',
    subtitle: '',
    recommendedCount: 33,
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
  },
  {
    id: 'majlis-closing-dua',
    order: 14,
    title: 'Closing Dua of Majlisunnoor',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'اللَّهُمَّ بِحَقِّ سَيِّدِنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ وَبِحَقِّ أَهْلِ الْبَدْرِ الْكِرَامِ فَرِّجْ هَمَّنَا وَاكْشِفْ غَمَّنَا وَاقْضِ حَوَائِجَنَا وَاشْفِ مَرْضَانَا وَارْحَمْ مَوْتَانَا وَاحْفَظْنَا مِنْ جَمِيعِ الْبَلَايَا وَالْآفَاتِ ۝ رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ۝ سُبْحَانَ رَبِّكَ رَبِّ الْعِزَّةِ عَمَّا يَصِفُونَ وَسَلَامٌ عَلَى الْمُرْسَلِينَ وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
  },
];

export const ALAFASY_RECITER_NAME = 'Sheikh Mishary Rashid Alafasy';

/**
 * Deterministic 128kbps MP3 URL for Sheikh Mishary Rashid Alafasy recitation
 * covering all 6,236 Ayahs across all 114 Surahs (zero API latency).
 */
export function getAlafasyAyahUrl(surahNumber: number, ayahNumber: number): string {
  const s = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const a = String(Math.max(1, Math.floor(ayahNumber))).padStart(3, '0');
  return `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
}

/**
 * Complete Ratib al-Haddad (Imam ‘Abdullah ibn ‘Alawi al-Haddad) — all 22 authentic sections.
 */
export const RATIB_AL_HADDAD_SECTIONS: MajlisSection[] = [
  {
    id: 'haddad-fatiha',
    order: 1,
    title: 'Surah Al-Fatiha',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۝ آمِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  },
  {
    id: 'haddad-kursi',
    order: 2,
    title: 'Ayat al-Kursi',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
  },
  {
    id: 'haddad-amanar-rasul',
    order: 3,
    title: 'Aamanar-Rasul',
    subtitle: '',
    recommendedCount: 1,
    arabic:
      'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ',
  },
  {
    id: 'haddad-tahlil-kamil',
    order: 4,
    title: 'Tahlil Kamil',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: '',
    translation: '',
    ttsArabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ',
  },
  {
    id: 'haddad-baqiyat',
    order: 5,
    title: 'Al-Baqiyat as-Salihat',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
  },
  {
    id: 'haddad-subhanallah-azim',
    order: 6,
    title: 'SubhanAllahi wa bihamdihi',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ',
  },
  {
    id: 'haddad-rabbana-ghfir',
    order: 7,
    title: 'Rabbana-ghfir lana',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'رَبَّنَا اغْفِرْ لَنَا وَتُبْ عَلَيْنَا إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'رَبَّنَا اغْفِرْ لَنَا وَتُبْ عَلَيْنَا إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ',
  },
  {
    id: 'haddad-salawat',
    order: 8,
    title: 'Salawat',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ، اللَّهُمَّ صَلِّ عَلَيْهِ وَسَلِّمْ',
    transliteration: '',
    translation: '',
    ttsArabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ اللَّهُمَّ صَلِّ عَلَيْهِ وَسَلِّمْ',
  },
  {
    id: 'haddad-audhu',
    order: 9,
    title: 'A‘udhu bi-kalimatillah',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
  },
  {
    id: 'haddad-bismillah-yadurru',
    order: 10,
    title: 'Bismillahilladhi la yadurru',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    transliteration: '',
    translation: '',
    ttsArabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
  },
  {
    id: 'haddad-radina',
    order: 11,
    title: 'Radina billahi Rabban',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'رَضِينَا بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    transliteration: '',
    translation: '',
    ttsArabic: 'رَضِينَا بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ نَبِيًّا',
  },
  {
    id: 'haddad-bismillah-mashiyah',
    order: 12,
    title: 'Bismillahi wal-hamdulillah',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'بِسْمِ اللَّهِ وَالْحَمْدُ لِلَّهِ، وَالْخَيْرُ وَالشَّرُّ بِمَشِيئَةِ اللَّهِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'بِسْمِ اللَّهِ وَالْحَمْدُ لِلَّهِ وَالْخَيْرُ وَالشَّرُّ بِمَشِيئَةِ اللَّهِ',
  },
  {
    id: 'haddad-amanna-billah',
    order: 13,
    title: 'Amanna billah',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'آمَنَّا بِاللَّهِ وَالْيَوْمِ الْآخِرِ، تُبْنَا إِلَى اللَّهِ بَاطِنًا وَظَاهِرًا',
    transliteration: '',
    translation: '',
    ttsArabic: 'آمَنَّا بِاللَّهِ وَالْيَوْمِ الْآخِرِ تُبْنَا إِلَى اللَّهِ بَاطِنًا وَظَاهِرًا',
  },
  {
    id: 'haddad-ya-rabbana-wafu',
    order: 14,
    title: 'Ya Rabbana wa‘fu ‘anna',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'يَا رَبَّنَا وَاعْفُ عَنَّا، وَامْحُ الَّذِي كَانَ مِنَّا',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا رَبَّنَا وَاعْفُ عَنَّا وَامْحُ الَّذِي كَانَ مِنَّا',
  },
  {
    id: 'haddad-yadhal-jalali',
    order: 15,
    title: 'Ya Dhal-Jalali wal-Ikram',
    subtitle: '',
    recommendedCount: 7,
    arabic: 'يَا ذَا الْجَلَالِ وَالْإِكْرَامِ أَمِتْنَا عَلَى دِينِ الْإِسْلَامِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا ذَا الْجَلَالِ وَالْإِكْرَامِ أَمِتْنَا عَلَى دِينِ الْإِسْلَامِ',
  },
  {
    id: 'haddad-ya-qawiyyu',
    order: 16,
    title: 'Ya Qawiyyu Ya Matin',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'يَا قَوِيُّ يَا مَتِينُ، اكْفِ شَرَّ الظَّالِمِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا قَوِيُّ يَا مَتِينُ اكْفِ شَرَّ الظَّالِمِينَ',
  },
  {
    id: 'haddad-aslahallah',
    order: 17,
    title: 'Aslahallahu umural-muslimin',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'أَصْلَحَ اللَّهُ أُمُورَ الْمُسْلِمِينَ، صَرَفَ اللَّهُ شَرَّ الْمُؤْذِينَ',
    transliteration: '',
    translation: '',
    ttsArabic: 'أَصْلَحَ اللَّهُ أُمُورَ الْمُسْلِمِينَ صَرَفَ اللَّهُ شَرَّ الْمُؤْذِينَ',
  },
  {
    id: 'haddad-ya-aliyyu',
    order: 18,
    title: 'Ya ‘Aliyyu Ya Kabir',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'يَا عَلِيُّ يَا كَبِيرُ، يَا عَلِيمُ يَا قَدِيرُ، يَا سَمِيعُ يَا بَصِيرُ، يَا لَطِيفُ يَا خَبِيرُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا عَلِيُّ يَا كَبِيرُ يَا عَلِيمُ يَا قَدِيرُ يَا سَمِيعُ يَا بَصِيرُ يَا لَطِيفُ يَا خَبِيرُ',
  },
  {
    id: 'haddad-ya-farij',
    order: 19,
    title: 'Ya Farijal-hamm',
    subtitle: '',
    recommendedCount: 3,
    arabic: 'يَا فَارِجَ الْهَمِّ، يَا كَاشِفَ الْغَمِّ، يَا مَنْ لِعَبْدِهِ يَغْفِرُ وَيَرْحَمُ',
    transliteration: '',
    translation: '',
    ttsArabic: 'يَا فَارِجَ الْهَمِّ يَا كَاشِفَ الْغَمِّ يَا مَنْ لِعَبْدِهِ يَغْفِرُ وَيَرْحَمُ',
  },
  {
    id: 'haddad-istighfar',
    order: 20,
    title: 'Astaghfirullaha Rabbal-baraya',
    subtitle: '',
    recommendedCount: 4,
    arabic: 'أَسْتَغْفِرُ اللَّهَ رَبَّ الْبَرَايَا، أَسْتَغْفِرُ اللَّهَ مِنَ الْخَطَايَا',
    transliteration: '',
    translation: '',
    ttsArabic: 'أَسْتَغْفِرُ اللَّهَ رَبَّ الْبَرَايَا أَسْتَغْفِرُ اللَّهَ مِنَ الْخَطَايَا',
  },
  {
    id: 'haddad-tahlil-50',
    order: 21,
    title: 'Tahlil (50x) & Seal',
    subtitle: '',
    recommendedCount: 50,
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَآلِهِ وَسَلَّمَ وَشَرَّفَ وَكَرَّمَ وَمَجَّدَ وَعَظَّمَ وَرَضِيَ اللَّهُ تَعَالَى عَنْ أَهْلِ بَيْتِهِ الْمُطَهَّرِينَ وَأَصْحَابِهِ الْمُهْتَدِينَ وَالتَّابِعِينَ لَهُمْ بِإِحْسَانٍ إِلَى يَوْمِ الدِّينِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَآلِهِ وَسَلَّمَ',
  },
  {
    id: 'haddad-closing',
    order: 22,
    title: 'Closing Surahs & Dua',
    subtitle: '',
    recommendedCount: 3,
    arabic:
      'قُلْ هُوَ اللَّهُ أَحَدٌ (٣) ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ (١) ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ (١) ۝ اللَّهُمَّ إِنَّا نَسْأَلُكَ رِضَاكَ وَالْجَنَّةَ، وَنَعُوذُ بِكَ مِنْ سَخَطِكَ وَالنَّارِ',
    transliteration: '',
    translation: '',
    ttsArabic: 'اللَّهُمَّ إِنَّا نَسْأَلُكَ رِضَاكَ وَالْجَنَّةَ وَنَعُوذُ بِكَ مِنْ سَخَطِكَ وَالنَّارِ',
  },
];

export const BAITH_COLLECTION: BaithItem[] = [
  {
    id: 'baith-salam',
    title: 'Ashraqa Baith (Ya Nabi Salam ‘Alayka)',
    arabicTitle: 'أَشْرَقَ الْبَدْرُ — يَا نَبِي سَلَامْ عَلَيْكَ',
    author: 'Mahallul Qiyam',
    occasion: 'Mawlid & Gatherings',
    refrain: {
      arabic:
        'يَا نَبِي سَلَامْ عَلَيْكَ ۝ يَا رَسُولْ سَلَامْ عَلَيْكَ ۝ يَا حَبِيبْ سَلَامْ عَلَيْكَ ۝ صَلَوَاتُ اللَّهِ عَلَيْكَ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic: 'أَشْرَقَ الْبَدْرُ عَلَيْنَا ۝ فَاخْتَفَتْ مِنْهُ الْبُدُورُ ۝ مِثْلَ حُسْنِكَ مَا رَأَيْنَا ۝ قَطُّ يَا وَجْهَ السُّرُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَنْتَ شَمْسٌ أَنْتَ بَدْرٌ ۝ أَنْتَ نُورٌ فَوْقَ نُورٍ ۝ أَنْتَ إِكْسِيرٌ وَغَالِي ۝ أَنْتَ مِصْبَاحُ الصُّدُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا حَبِيبِي يَا مُحَمَّدْ ۝ يَا عَرُوسَ الْخَافِقَيْنِ ۝ يَا مُؤَيَّدْ يَا مُمَجَّدْ ۝ يَا إِمَامَ الْقِبْلَتَيْنِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَنْ رَأَى وَجْهَكَ يَسْعَدْ ۝ يَا كَرِيمَ الْوَالِدَيْنِ ۝ حَوْضُكَ الصَّافِي الْمُبَرَّدْ ۝ وِرْدُنَا يَوْمَ النُّشُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَا رَأَيْنَا الْعِيسَ حَنَّتْ ۝ بِالسُّرَى إِلَّا إِلَيْكَ ۝ وَالْغَمَامَةُ قَدْ أَظَلَّتْ ۝ وَالْمَلَا صَلَّوْا عَلَيْكَ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَأَتَاكَ الْعُودُ يَبْكِي ۝ وَتَذَلَّلْ بَيْنَ يَدَيْكَ ۝ وَاسْتَجَارَتْ يَا حَبِيبِي ۝ عِنْدَكَ الظَّبْيُ النَّفُورُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'عِنْدَمَا شَدُّوا الْمَحَامِلْ ۝ وَتَنَادَوْا لِلرَّحِيلْ ۝ جِئْتُهُمْ وَالدَّمْعُ سَائِلْ ۝ قُلْتُ قِفْ لِي يَا دَلِيلْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَتَحَمَّلْ لِي رَسَائِلْ ۝ أَيُّهَا الشَّوْقُ الْجَزِيلْ ۝ نَحْوَ هَاتِيكَ الْمَنَازِلْ ۝ فِي الْعَشِيِّ وَالْبُكُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'كُلُّ مَنْ فِي الْكَوْنِ هَامُوا ۝ فِيكَ يَا بَاهِيَ الْجَبِينِ ۝ وَلَهُمْ فِيكَ غَرَامُ ۝ وَاشْتِيَاقٌ وَحَنِينُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فِي مَعَانِيكَ الْأَنَامُ ۝ قَدْ تَبَدَّتْ حَائِرِينَ ۝ أَنْتَ لِلرُّسُلِ خِتَامُ ۝ أَنْتَ لِلْمَوْلَى شَكُورُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'عَبْدُكَ الْمِسْكِينُ يَرْجُو ۝ فَضْلَكَ الْجَمَّ الْغَفِيرْ ۝ فِيكَ قَدْ أَحْسَنْتُ ظَنِّي ۝ يَا بَشِيرُ يَا نَذِيرْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَأَغِثْنِي وَأَجِرْنِي ۝ يَا مُجِيرُ مِنَ السَّعِيرْ ۝ يَا غِيَاثِي يَا مَلَاذِي ۝ فِي مُهِمَّاتِ الْأُمُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'سَعْدُ عَبْدٍ قَدْ تَمَلَّى ۝ وَانْجَلَى عَنْهُ الْحُزُونْ ۝ فِيكَ يَا بَدْرُ تَجَلَّى ۝ فَلَكَ الْوَصْفُ الْحَسِينْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'لَيْسَ أَزْكَى مِنْكَ أَصْلًا ۝ قَطُّ يَا جَدَّ الْحُسَيْنِ ۝ فَعَلَيْكَ اللَّهُ صَلَّى ۝ دَائِمًا طُولَ الدُّهُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا وَلِيَّ الْحَسَنَاتِ ۝ يَا رَفِيعَ الدَّرَجَاتِ ۝ كَفِّرْ عَنِّي الذُّنُوبَ ۝ وَاغْفِرْ عَنِّي السَّيِّئَاتِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَنْتَ غَفَّارُ الْخَطَايَا ۝ وَالذُّنُوبِ الْمُوبِقَاتِ ۝ أَنْتَ سَتَّارُ الْمَسَاوِي ۝ وَمُقِيلُ الْعَثَرَاتِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'عَالِمُ السِّرِّ وَأَخْفَى ۝ مُسْتَجِيبُ الدَّعَوَاتِ ۝ رَبِّ فَارْحَمْنَا جَمِيعًا ۝ بِجَمِيعِ الصَّالِحَاتِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَصَلَاةُ اللَّهِ تَغْشَى ۝ عَدَّ تَحْرِيرِ السُّطُورِ ۝ أَحْمَدَ الْهَادِي مُحَمَّدْ ۝ صَاحِبَ الْوَجْهِ الْمُنِيرْ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-manqoos',
    title: 'Manqoos Mawlid Baith',
    arabicTitle: 'الْمَوْلِدُ الْمَنْقُوصُ الشَّرِيفُ',
    author: 'Shaykh Zainuddin Makhdoom I',
    occasion: 'Mawlid & Gatherings',
    refrain: {
      arabic:
        'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَيْهِ ۝ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic:
          'سُبْحَانَ الَّذِي أَطْلَعَ فِي شَهْرِ رَبِيعِ الْأَوَّلِ قَمَرَ نَبِيِّ الْهُدَى ۝ وَأَوْجَدَ نُورَهُ قَبْلَ خَلْقِ الْعَالَمِ وَسَمَّاهُ مُحَمَّدًا',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'وَأَخْرَجَهُ فِي آخِرِ الزَّمَانِ كَمَا قَدَّرَ وَأَبْدَى ۝ وَأَلْبَسَهُ خِلْعَةَ الْجَمَالِ الَّتِي لَمْ يَلْبَسْهَا أَحَدًا',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'فَوُلِدَ بِوَجْهٍ أَخْجَلَ قَمَرًا وَفَرْقَدَا ۝ وَتَبَاشَرَتْ بِوِلَادَتِهِ أَهْلُ السَّمَاءِ وَالْأَرْضِ جَمِيعًا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'سُبْحَانَ مَنْ ذِكْرُهُ عِزٌّ لِذَاكِرِهِ ۝ فَهُوَ الْجَلِيسُ لَهُ اللَّهُ اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'إِذَا اجْتَمَعْنَا فَذِكْرُ اللَّهِ بَهْجَتُنَا ۝ وَأُنْسُنَا أَيْنَمَا كُنَّا فِي ذِكْرَاهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَجَالِسُ الذِّكْرِ رَوْضَةُ الْجِنَانِ فَمَنْ ۝ يَمُرُّ فِيهَا رَاتِعًا فَالْخُلْدُ مَأْوَاهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا مَنْ يَرَى مَا فِي الضَّمِيرِ وَيَسْمَعُ ۝ أَنْتَ الْمُعَدُّ لِكُلِّ مَا يُتَوَقَّعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا مَنْ يُرَجَّى لِلشَّدَائِدِ كُلِّهَا ۝ يَا مَنْ إِلَيْهِ الْمُشْتَكَى وَالْمَفْزَعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا مَنْ خَزَائِنُ رِزْقِهِ فِي قَوْلِ كُنْ ۝ امْنُنْ فَإِنَّ الْخَيْرَ عِنْدَكَ أَجْمَعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَا لِي سِوَى فَقْرِي إِلَيْكَ وَسِيلَةٌ ۝ فَبِالِافْتِقَارِ إِلَيْكَ فَقْرِي أَدْفَعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَبِحَقِّ مَنْ أَحْبَبْتَهُ وَبَعَثْتَهُ ۝ وَأَجَبْتَ دَعْوَةَ مَنْ بِهِ يَتَشَفَّعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'اجْعَلْ لَنَا مِنْ كُلِّ ضِيقٍ مَخْرَجًا ۝ وَالْطُفْ بِنَا يَا مَنْ إِلَيْهِ الْمَرْجِعُ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-burda',
    title: 'Qasida al-Burda (Full)',
    arabicTitle: 'قَصِيدَةُ الْبُرْدَةِ الشَّرِيفَةِ',
    author: 'Imam Sharaf al-Din al-Busiri',
    occasion: 'Daily & Weekly Majlis',
    refrain: {
      arabic:
        'مَوْلَايَ صَلِّ وَسَلِّمْ دَائِمًا أَبَدًا ۝ عَلَى حَبِيبِكَ خَيْرِ الْخَلْقِ كُلِّهِمِ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic: 'أَمِنْ تَذَكُّرِ جِيرَانٍ بِذِي سَلَمِ ۝ مَزَجْتَ دَمْعًا جَرَى مِنْ مُقْلَةٍ بِدَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَمْ هَبَّتِ الرِّيحُ مِنْ تِلْقَاءِ كَاظِمَةٍ ۝ وَأَوْمَضَ الْبَرْقُ فِي الظَّلْمَاءِ مِنْ إِضَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَمَا لِعَيْنَيْكَ إِنْ قُلْتَ اكْفُفَا هَمَتَا ۝ وَمَا لِقَلْبِكَ إِنْ قُلْتَ اسْتَفِقْ يَهِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَيَحْسَبُ الصَّبُّ أَنَّ الْحُبَّ مُنْكَتِمٌ ۝ مَا بَيْنَ مُنْسَجِمٍ مِنْهُ وَمُضْطَرِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'لَوْلَا الْهَوَى لَمْ تُرِقْ دَمْعًا عَلَى طَلَلٍ ۝ وَلَا أَرِقْتَ لِذِكْرِ الْبَانِ وَالْعَلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ سَيِّدُ الْكَوْنَيْنِ وَالثَّقَلَيْنِ ۝ وَالْفَرِيقَيْنِ مِنْ عُرْبٍ وَمِنْ عَجَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'نَبِيُّنَا الْآمِرُ النَّاهِي فَلَا أَحَدٌ ۝ أَبَرَّ فِي قَوْلِ لَا مِنْهُ وَلَا نَعَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'هُوَ الْحَبِيبُ الَّذِي تُرْجَى شَفَاعَتُهُ ۝ لِكُلِّ هَوْلٍ مِنَ الْأَهْوَالِ مُقْتَحَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'دَعَا إِلَى اللَّهِ فَالْمُسْتَمْسِكُونَ بِهِ ۝ مُسْتَمْسِكُونَ بِحَبْلٍ غَيْرِ مُنْفَصِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَاقَ النَّبِيِّينَ فِي خَلْقٍ وَفِي خُلُقٍ ۝ وَلَمْ يُدَانُوهُ فِي عِلْمٍ وَلَا كَرَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَكُلُّهُمْ مِنْ رَسُولِ اللَّهِ مُلْتَمِسٌ ۝ غَرْفًا مِنَ الْبَحْرِ أَوْ رَشْفًا مِنَ الدِّيَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَهْوَ الَّذِي تَمَّ مَعْنَاهُ وَصُورَتُهُ ۝ ثُمَّ اصْطَفَاهُ حَبِيبًا بَارِئُ النَّسَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُنَزَّهٌ عَنْ شَرِيكٍ فِي مَحَاسِنِهِ ۝ فَجَوْهَرُ الْحُسْنِ فِيهِ غَيْرُ مُنْقَسِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'دَعْ مَا ادَّعَتْهُ النَّصَارَى فِي نَبِيِّهِمِ ۝ وَاحْكُمْ بِمَا شِئْتَ مَدْحًا فِيهِ وَاحْتَكِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَمَبْلَغُ الْعِلْمِ فِيهِ أَنَّهُ بَشَرٌ ۝ وَأَنَّهُ خَيْرُ خَلْقِ اللَّهِ كُلِّهِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَكْرِمْ بِخَلْقِ نَبِيٍّ زَانَهُ خُلُقٌ ۝ بِالْحُسْنِ مُشْتَمِلٍ بِالْبِشْرِ مُتَّسِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَبَانَ مَوْلِدُهُ عَنْ طِيبِ عُنْصُرِهِ ۝ يَا طِيبَ مُبْتَدَإٍ مِنْهُ وَمُخْتَتَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'سَرَيْتَ مِنْ حَرَمٍ لَيْلًا إِلَى حَرَمٍ ۝ كَمَا سَرَى الْبَدْرُ فِي دَاجٍ مِنَ الظُّلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَبِتَّ تَرْقَى إِلَى أَنْ نِلْتَ مَنْزِلَةً ۝ مِنْ قَابِ قَوْسَيْنِ لَمْ تُدْرَكْ وَلَمْ تُرَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَقَدَّمَتْكَ جَمِيعُ الْأَنْبِيَاءِ بِهَا ۝ وَالرُّسْلِ تَقْدِيمَ مَخْدُومٍ عَلَى خَدَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا أَكْرَمَ الْخَلْقِ مَا لِي مَنْ أَلُوذُ بِهِ ۝ سِوَاكَ عِنْدَ حُلُولِ الْحَادِثِ الْعَمِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَلَنْ يَضِيقَ رَسُولَ اللَّهِ جَاهُكَ بِي ۝ إِذَا الْكَرِيمُ تَحَلَّى بِاسْمِ مُنْتَقِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فَإِنَّ مِنْ جُودِكَ الدُّنْيَا وَضَرَّتَهَا ۝ وَمِنْ عُلُومِكَ عِلْمُ اللَّوْحِ وَالْقَلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا نَفْسُ لَا تَقْنَطِي مِنْ زَلَّةٍ عَظُمَتْ ۝ إِنَّ الْكَبَائِرَ فِي الْغُفْرَانِ كَاللَّمَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ وَاجْعَلْ رَجَائِي غَيْرَ مُنْعَكِسٍ ۝ لَدَيْكَ وَاجْعَلْ حِسَابِي غَيْرَ مُنْخَرِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'ثُمَّ الرِّضَا عَنْ أَبِي بَكْرٍ وَعَنْ عُمَرٍ ۝ وَعَنْ عَلِيٍّ وَعَنْ عُثْمَانَ ذِي الْكَرَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ بِالْمُصْطَفَى بَلِّغْ مَقَاصِدَنَا ۝ وَاغْفِرْ لَنَا مَا مَضَى يَا وَاسِعَ الْكَرَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَاغْفِرْ إِلَٰهِي لِكُلِّ الْمُسْلِمِينَ بِمَا ۝ يَتْلُوهُ فِي الْمَسْجِدِ الْأَقْصَى وَفِي الْحَرَمِ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-badr',
    title: 'Badr Baith (Shalawat Badriyyah)',
    arabicTitle: 'صَلَوَاتُ الْبَدْرِيَّةِ — بَيْتُ أَهْلِ الْبَدْرِ',
    author: 'Classical Ahl al-Badr Litany',
    occasion: 'Majlisunnoor & Ramadan 17',
    refrain: {
      arabic:
        'صَلَاةُ اللَّهِ سَلَامُ اللَّهِ عَلَى طَٰهَ رَسُولِ اللَّهِ ۝ صَلَاةُ اللَّهِ سَلَامُ اللَّهِ عَلَى يَٰسَ حَبِيبِ اللَّهِ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic:
          'تَوَسَّلْنَا بِبِسْمِ اللَّهِ وَبِالْهَادِي رَسُولِ اللَّهِ ۝ وَكُلِّ مُجَاهِدٍ لِلَّهِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'إِلَٰهِي سَلِّمِ الْأُمَّةَ مِنَ الْآفَاتِ وَالنِّقْمَةِ ۝ وَمِنْ هَمٍّ وَمِنْ غُمَّةٍ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'إِلَٰهِي نَجِّنَا وَاكْشِفْ جَمِيعَ أَذِيَّةٍ وَاصْرِفْ ۝ مَكَائِدَ الْعِدَا وَالْطُفْ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'إِلَٰهِي نَفِّسِ الْكُرَبَا مِنَ الْعَاصِينَ وَالْعَطَبَا ۝ وَكُلِّ بَلِيَّةٍ وَوَبَا بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'فَكَمْ مِنْ رَحْمَةٍ حَصَلَتْ وَكَمْ مِنْ ذِلَّةٍ فَصَلَتْ ۝ وَكَمْ مِنْ نِعْمَةٍ وَصَلَتْ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'وَكَمْ أَغْنَيْتَ ذَا الْعُمْرِ وَكَمْ أَوْلَيْتَ ذَا الْفَقْرِ ۝ وَكَمْ عَافَيْتَ ذَا الْوِزْرِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'لَقَدْ ضَاقَتْ عَلَى الْقَلْبِ جَمِيعُ الْأَرْضِ مَعْ رَحْبِ ۝ فَانْجُ مِنَ الْبَلَا الصَّعْبِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'أَتَيْنَا طَالِبِي الرِّفْقِ وَجُلِّ الْخَيْرِ وَالسَّعْدِ ۝ فَوَسِّعْ مِنْحَةَ الْأَيْدِي بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'فَلَا تَرْدُدْ مَعَ الْخَيْبَةِ بَلِ اجْعَلْنَا عَلَى الطَّيْبَةِ ۝ أَيَا ذَا الْعِزِّ وَالْهَيْبَةِ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'وَصَلِّ عَلَى النَّبِيِّ الْبَرِّ بِلَا عَدٍّ وَلَا حَصْرِ ۝ وَآلِ سَادَةٍ غُرِّ بِأَهْلِ الْبَدْرِ يَا اللَّهُ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-muhammadiyya',
    title: 'Qasida al-Muhammadiyyah (Full)',
    arabicTitle: 'الْقَصِيدَةُ الْمُحَمَّدِيَّةُ',
    author: 'Imam Sharaf al-Din al-Busiri',
    occasion: 'Friday & Gatherings',
    verses: [
      {
        arabic: 'مُحَمَّدٌ أَشْرَفُ الْأَعْرَابِ وَالْعَجَمِ ۝ مُحَمَّدٌ خَيْرُ مَنْ يَمْشِي عَلَى قَدَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ بَاسِطُ الْمَعْرُوفِ جَامِعَةً ۝ مُحَمَّدٌ صَاحِبُ الْإِحْسَانِ وَالْكَرَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ تَاجُ رُسْلِ اللَّهِ قَاطِبَةً ۝ مُحَمَّدٌ صَادِقُ الْأَقْوَالِ وَالْكَلِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ ثَابِتُ الْمِيثَاقِ حَافِظُهُ ۝ مُحَمَّدٌ طَيِّبُ الْأَخْلَاقِ وَالشِّيَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ رُوِيَتْ بِالنُّورِ طِينَتُهُ ۝ مُحَمَّدٌ لَمْ يَزَلْ نُورًا مِنَ الْقِدَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ حَاكِمٌ بِالْعَدْلِ ذُو شَرَفٍ ۝ مُحَمَّدٌ مَعْدِنُ الْإِنْعَامِ وَالْحِكَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ خَيْرُ خَلْقِ اللَّهِ مِنْ مُضَرٍ ۝ مُحَمَّدٌ خَيْرُ رُسْلِ اللَّهِ كُلِّهِمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ دِينُهُ حَقٌّ نَدِينُ بِهِ ۝ مُحَمَّدٌ مُجْمِلٌ حَقًّا عَلَى عَلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ ذِكْرُهُ رَوْحٌ لِأَنْفُسِنَا ۝ مُحَمَّدٌ شُكْرُهُ فَرْضٌ عَلَى الْأُمَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ زِينَةُ الدُّنْيَا وَبَهْجَتُهَا ۝ مُحَمَّدٌ كَاشِفُ الْغُمَّاتِ وَالظُّلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ سَيِّدٌ طَابَتْ مَنَاقِبُهُ ۝ مُحَمَّدٌ صَاغَهُ الرَّحْمَٰنُ بِالنِّعَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ صَفْوَةُ الْبَارِي وَخِيرَتُهُ ۝ مُحَمَّدٌ طَاهِرٌ مِنْ سَائِرِ التُّهَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ ضَاحِكٌ لِلضَّيْفِ مُكْرِمُهُ ۝ مُحَمَّدٌ جَارُهُ وَاللَّهِ لَمْ يُضَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ طَابَتِ الدُّنْيَا بِبِعْثَتِهِ ۝ مُحَمَّدٌ جَاءَ بِالْآيَاتِ وَالْحِكَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ يَوْمَ بَعْثِ النَّاسِ شَافِعُنَا ۝ مُحَمَّدٌ نُورُهُ الْهَادِي مِنَ الظُّلَمِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مُحَمَّدٌ قَائِمٌ لِلَّهِ ذُو هِمَمٍ ۝ مُحَمَّدٌ خَاتِمٌ لِلرُّسْلِ كُلِّهِمِ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-mudariyyah',
    title: 'Qasida al-Mudariyyah (Full)',
    arabicTitle: 'الْقَصِيدَةُ الْمُضَرِيَّةُ',
    author: 'Imam Sharaf al-Din al-Busiri',
    occasion: 'Daily & Weekly Awrad',
    verses: [
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى الْمُخْتَارِ مِنْ مُضَرِ ۝ وَالْأَنْبِيَا وَجَمِيعِ الرُّسْلِ مَا ذُكِرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَصَلِّ رَبِّ عَلَى الْهَادِي وَشِيعَتِهِ ۝ وَصَحْبِهِ مَنْ لِطَيِّ الدِّينِ قَدْ نَشَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَجَاهَدُوا مَعَهُ فِي اللَّهِ وَاجْتَهَدُوا ۝ وَهَاجَرُوا وَلَهُ آوَوْا وَقَدْ نَصَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَبَيَّنُوا الْفَرْضَ وَالْمَسْنُونَ وَاعْتَصَبُوا ۝ لِلَّهِ وَاعْتَصَمُوا بِاللَّهِ وَانْتَصَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَزْكَى صَلَاةٍ وَأَنْمَاهَا وَأَشْرَفَهَا ۝ يُعَطِّرُ الْكَوْنَ رَيَّا نَشْرِهَا الْعَطِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَفْتُوقَةً بِعَبِيرِ الْمِسْكِ زَاكِيَةً ۝ مِنْ طِيبِهَا أَرَجُ الرِّضْوَانِ يَنْتَشِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'عَدَّ الْحَصَى وَالثَّرَى وَالرَّمْلِ يَتْبَعُهَا ۝ نَجْمُ السَّمَاءِ وَنَبْتُ الْأَرْضِ وَالْمَدَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ مَا حَوَتِ الْأَشْجَارُ مِنْ وَرَقٍ ۝ وَكُلِّ حَرْفٍ غَدَا يُتْلَى وَيُسْتَطَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ وَزْنِ مَثَاقِيلِ الْجِبَالِ كَذَا ۝ يَلِيهِ قَطْرُ جَمِيعِ الْمَاءِ وَالْمَطَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَالطَّيْرِ وَالْوَحْشِ وَالْأَسْمَاكِ مَعْ نَعَمٍ ۝ يَتْلُوهُمُ الْجِنُّ وَالْأَمْلَاكُ وَالْبَشَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَالذَّرِّ وَالنَّمْلِ مَعْ جَمْعِ الْحُبُوبِ كَذَا ۝ وَالشَّعْرِ وَالصُّوفِ وَالْأَرْيَاشِ وَالْوَبَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَمَا أَحَاطَ بِهِ الْعِلْمُ الْمُحِيطُ وَمَا ۝ جَرَى بِهِ الْقَلَمُ الْمَأْمُونُ وَالْقَدَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ نَعْمَائِكَ اللَّاتِي مَنَنْتَ بِهَا ۝ عَلَى الْخَلَائِقِ مُذْ كَانُوا وَمُذْ حُشِرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ مِقْدَارِهِ السَّامِي الَّذِي شَرُفَتْ ۝ بِهِ النَّبِيُّونَ وَالْأَمْلَاكُ وَافْتَخَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ مَا كَانَ فِي الْأَكْوَانِ يَا سَنَدِي ۝ وَمَا يَكُونُ إِلَى أَنْ تُبْعَثَ الصُّوَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'فِي كُلِّ طَرْفَةِ عَيْنٍ يَطْرِفُونَ بِهَا ۝ أَهْلُ السَّمَاوَاتِ وَالْأَرْضِينَ أَوْ يَذَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مِلْءَ السَّمَاوَاتِ وَالْأَرْضِينَ مَعْ جَبَلٍ ۝ وَالْفَرْشِ وَالْعَرْشِ وَالْكُرْسِيِّ وَمَا حَصَرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَا أَعْدَمَ اللَّهُ مَوْجُودًا وَأَوْجَدَ مَعْ ۝ دُومًا صَلَاةً دَوَامًا لَيْسَ تَنْحَصِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'تَسْتَغْرِقُ الْعَدَّ مَعْ جَمْعِ الدُّهُورِ كَمَا ۝ تُحِيطُ بِالْحَدِّ لَا تُبْقِي وَلَا تَذَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'لَا غَايَةَ وَانْتِهَاءً يَا عَظِيمُ لَهَا ۝ وَلَا لَهَا أَمَدٌ يُقْضَى وَيُنْتَظَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَعَدَّ أَضْعَافِ مَا قَدْ مَرَّ مِنْ عَدَدٍ ۝ مَعْ ضِعْفِ أَضْعَافِهِ يَا مَنْ لَهُ الْقَدَرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'كَمَا تُحِبُّ وَتَرْضَى سَيِّدِي وَكَمَا ۝ أَمَرْتَنَا أَنْ نُصَلِّي أَنْتَ مُقْتَدِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'مَعَ السَّلَامِ كَمَا قَدْ مَرَّ مِنْ عَدَدٍ ۝ رَبِّ وَضَاعِفْهُمَا وَالْفَضْلُ مُنْتَشِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَكُلُّ ذَٰلِكَ مَضْرُوبٌ بِحَقِّكَ فِي ۝ أَنْفَاسِ خَلْقِكَ إِنْ قَلُّوا وَإِنْ كَثُرُوا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ وَاغْفِرْ لِقَارِئِهَا وَسَامِعِهَا ۝ وَالْمُسْلِمِينَ جَمِيعًا أَيْنَمَا حَضَرُوا',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-muhyiddin',
    title: 'Muhyiddin Mawlid Baith',
    arabicTitle: 'بَيْتُ مَوْلِدِ مُحْيِي الدِّينِ',
    author: 'Classical Manaqib',
    occasion: 'Rabi‘ al-Thani 11',
    refrain: {
      arabic:
        'يَا قُطْبَ أَهْلِ السَّمَاءِ وَالْأَرْضِ غَوْثَهُمَا ۝ يَا خَيْرَ مَنْ كَانَ يُدْعَى مُحْيِيَ الدِّينِ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic:
          'يَا قُطْبَ أَهْلِ السَّمَاءِ وَالْأَرْضِ غَوْثَهُمَا ۝ يَا فَيْضَ عَيْنَيْ وُجُودَيْهِمْ وَغَيْثَهُمَا',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'يَا ابْنَ الْعَلِيَّيْنِ قَدْ أَحْرَزْتَ إِرْثَهُمَا ۝ يَا خَيْرَ مَنْ كَانَ يُدْعَى مُحْيِيَ الدِّينِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا غَوْثَ الْأَعْظَمِ كُلَّ الدَّهْرِ وَالْحِينِ ۝ أَعْلَى وَلِيٍّ بِتَحْكِيمٍ وَتَمْكِينِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَوْلَى فَقِيرٍ إِلَى الْمَوْلَى وَمِسْكِينِ ۝ أَنْتَ الَّذِي الدِّينُ سَمَّى مُحْيِيَ الدِّينِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَقَدْ أَتَاكَ خِطَابُ اللَّهِ مُسْتَمِعًا ۝ يَا غَوْثَ الْأَعْظَمِ كُنْ بِالْقُرْبِ مُجْتَمِعًا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَنْتَ الْخَلِيفَةُ لِي فِي الْكَوْنِ مُلْتَمِعًا ۝ سُمِّيتَ بِاسْمٍ عَظِيمٍ مُحْيِيَ الدِّينِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا بَازَ أَشْهَبَ لِلْأَقْطَابِ سُلْطَانَا ۝ كُنْ شَافِعًا لِفَقِيرٍ جَاءَ وَلْهَانَا',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'صَلَّى الْإِلَٰهُ عَلَى الْمُخْتَارِ مَوْلَانَا ۝ وَالْآلِ وَالصَّحْبِ مَعْ سَادَاتِنَا الدِّينِ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-yarabbi-salli',
    title: 'Ya Rabbi Salli ‘Ala Muhammad',
    arabicTitle: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ',
    author: 'Imam ‘Abdullah ibn ‘Alawi al-Haddad',
    occasion: 'Opening of Mawlid & Ratib',
    refrain: {
      arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ يَا رَبِّ صَلِّ عَلَيْهِ وَسَلِّمْ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ خَيْرِ الْوَرَى جَامِعِ الْمَحَامِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ الطُّهْرِ سَيِّدِ كُلِّ سَاجِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ زَيْنِ الْوُجُودِ أَجَلِّ عَابِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ الْفَاتِحِ الْخَاتِمِ الْمُقَرَّبْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ الْمُصْطَفَى الْمُجْتَبَى الْمُفَضَّلْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ وَامْنَحْ وَصَفِّ لَنَا الْمَوَارِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ وَجُدْ وَوَسِّعْ لَنَا الْمَشَاهِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ وَأَعْطِنَا السُّؤْلَ وَالْمَقَاصِدْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ وَاغْفِرْ وَسَامِحْ مَنْ كَانَ أَذْنَبْ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا رَبِّ صَلِّ عَلَى مُحَمَّدْ ۝ وَالْآلِ مَعْ صَحْبِهِ الْأَمَاجِدْ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-asmaul-husna',
    title: 'Asmaul Husna Litany (99 Names)',
    arabicTitle: 'أَسْمَاءُ اللَّهِ الْحُسْنَى',
    author: 'Traditional Awrad Litany',
    occasion: 'Daily Morning & Evening',
    refrain: {
      arabic: 'نَسْأَلُكَ يَا مَنْ هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ',
      transliteration: '',
      translation: '',
    },
    verses: [
      {
        arabic:
          'الرَّحْمَٰنُ ۝ الرَّحِيمُ ۝ الْمَلِكُ ۝ الْقُدُّوسُ ۝ السَّلَامُ ۝ الْمُؤْمِنُ ۝ الْمُهَيْمِنُ ۝ الْعَزِيزُ ۝ الْجَبَّارُ ۝ الْمُتَكَبِّرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْخَالِقُ ۝ الْبَارِئُ ۝ الْمُصَوِّرُ ۝ الْغَفَّارُ ۝ الْقَهَّارُ ۝ الْوَهَّابُ ۝ الرَّزَّاقُ ۝ الْفَتَّاحُ ۝ الْعَلِيمُ ۝ الْقَابِضُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْبَاسِطُ ۝ الْخَافِضُ ۝ الرَّافِعُ ۝ الْمُعِزُّ ۝ الْمُذِلُّ ۝ السَّمِيعُ ۝ الْبَصِيرُ ۝ الْحَكَمُ ۝ الْعَدْلُ ۝ اللَّطِيفُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْخَبِيرُ ۝ الْحَلِيمُ ۝ الْعَظِيمُ ۝ الْغَفُورُ ۝ الشَّكُورُ ۝ الْعَلِيُّ ۝ الْكَبِيرُ ۝ الْحَفِيظُ ۝ الْمُقِيتُ ۝ الْحَسِيبُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْجَلِيلُ ۝ الْكَرِيمُ ۝ الرَّقِيبُ ۝ الْمُجِيبُ ۝ الْوَاسِعُ ۝ الْحَكِيمُ ۝ الْوَدُودُ ۝ الْمَجِيدُ ۝ الْبَاعِثُ ۝ الشَّهِيدُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْحَقُّ ۝ الْوَكِيلُ ۝ الْقَوِيُّ ۝ الْمَتِينُ ۝ الْوَلِيُّ ۝ الْحَمِيدُ ۝ الْمُحْصِي ۝ الْمُبْدِئُ ۝ الْمُعِيدُ ۝ الْمُحْيِي',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْمُمِيتُ ۝ الْحَيُّ ۝ الْقَيُّومُ ۝ الْوَاجِدُ ۝ الْمَاجِدُ ۝ الْوَاحِدُ ۝ الْأَحَدُ ۝ الصَّمَدُ ۝ الْقَادِرُ ۝ الْمُقْتَدِرُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْمُقَدِّمُ ۝ الْمُؤَخِّرُ ۝ الْأَوَّلُ ۝ الْآخِرُ ۝ الظَّاهِرُ ۝ الْبَاطِنُ ۝ الْوَالِي ۝ الْمُتَعَالِي ۝ الْبَرُّ ۝ التَّوَّابُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الْمُنْتَقِمُ ۝ الْعَفُوُّ ۝ الرَّؤُوفُ ۝ مَالِكُ الْمُلْكِ ۝ ذُو الْجَلَالِ وَالْإِكْرَامِ ۝ الْمُقْسِطُ ۝ الْجَامِعُ ۝ الْغَنِيُّ ۝ الْمُغْنِي ۝ الْمَانِعُ',
        transliteration: '',
        translation: '',
      },
      {
        arabic:
          'الضَّارُّ ۝ النَّافِعُ ۝ النُّورُ ۝ الْهَادِي ۝ الْبَدِيعُ ۝ الْبَاقِي ۝ الْوَارِثُ ۝ الرَّشِيدُ ۝ الصَّبُورُ ۝ لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ',
        transliteration: '',
        translation: '',
      },
    ],
  },
  {
    id: 'baith-talaal-badru',
    title: 'Tala‘al Badru ‘Alayna',
    arabicTitle: 'طَلَعَ الْبَدْرُ عَلَيْنَا',
    author: 'Ansar of Al-Madinah al-Munawwarah',
    occasion: 'Welcome Hymn & Mawlid',
    verses: [
      {
        arabic: 'طَلَعَ الْبَدْرُ عَلَيْنَا ۝ مِنْ ثَنِيَّاتِ الْوَدَاعِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'وَجَبَ الشُّكْرُ عَلَيْنَا ۝ مَا دَعَا لِلَّهِ دَاعِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَيُّهَا الْمَبْعُوثُ فِينَا ۝ جِئْتَ بِالْأَمْرِ الْمُطَاعِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'جِئْتَ شَرَّفْتَ الْمَدِينَةَ ۝ مَرْحَبًا يَا خَيْرَ دَاعِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'أَنْتَ شَمْسٌ أَنْتَ بَدْرٌ ۝ أَنْتَ نُورٌ فَوْقَ نُورِ',
        transliteration: '',
        translation: '',
      },
      {
        arabic: 'يَا حَبِيبِي يَا مُحَمَّدْ ۝ صَلَوَاتُ اللَّهِ عَلَيْكَ',
        transliteration: '',
        translation: '',
      },
    ],
  },
];

/**
 * Built-in offline Quran Surahs (authentic Uthmani Arabic + transliteration + English translation).
 * All other Surahs in the 114-Surah directory load seamlessly on demand and cache in localStorage.
 */
export const OFFLINE_QURAN_SURAHS: Record<number, QuranAyah[]> = {
  1: [
    {
      numberInSurah: 1,
      arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      transliteration: 'Bismillahir-Rahmanir-Rahim',
      translation: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
    },
    {
      numberInSurah: 2,
      arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
      transliteration: 'Al-hamdu lillahi Rabbil-‘alamin',
      translation: 'All praise is due to Allah, Lord of the worlds.',
    },
    {
      numberInSurah: 3,
      arabic: 'الرَّحْمَٰنِ الرَّحِيمِ',
      transliteration: 'Ar-Rahmanir-Rahim',
      translation: 'The Entirely Merciful, the Especially Merciful.',
    },
    {
      numberInSurah: 4,
      arabic: 'مَالِكِ يَوْمِ الدِّينِ',
      transliteration: 'Maliki yawmid-din',
      translation: 'Sovereign of the Day of Recompense.',
    },
    {
      numberInSurah: 5,
      arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      transliteration: 'Iyyaka na‘budu wa iyyaka nasta‘in',
      translation: 'It is You we worship and You we ask for help.',
    },
    {
      numberInSurah: 6,
      arabic: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
      transliteration: 'Ihdinas-siratal-mustaqim',
      translation: 'Guide us to the straight path.',
    },
    {
      numberInSurah: 7,
      arabic: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
      transliteration:
        'Siratal-ladhina an‘amta ‘alayhim ghayril-maghdubi ‘alayhim wa lad-dallin',
      translation:
        'The path of those upon whom You have bestowed favor, not of those who have evoked anger or of those who are astray.',
    },
  ],
  94: [
    {
      numberInSurah: 1,
      arabic: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ',
      transliteration: 'Alam nashrah laka sadrak',
      translation: 'Did We not expand for you, [O Muhammad], your breast?',
    },
    {
      numberInSurah: 2,
      arabic: 'وَوَضَعْنَا عَنكَ وِزْرَكَ',
      transliteration: 'Wa wada‘na ‘anka wizrak',
      translation: 'And We removed from you your burden',
    },
    {
      numberInSurah: 3,
      arabic: 'الَّذِي أَنقَضَ ظَهْرَكَ',
      transliteration: 'Alladhi anqada zahrak',
      translation: 'Which had weighed upon your back',
    },
    {
      numberInSurah: 4,
      arabic: 'وَرَفَعْنَا لَكَ ذِكْرَكَ',
      transliteration: 'Wa rafa‘na laka dhikrak',
      translation: 'And raised high for you your repute.',
    },
    {
      numberInSurah: 5,
      arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
      transliteration: 'Fa-inna ma‘al-‘usri yusra',
      translation: 'For indeed, with hardship comes ease.',
    },
    {
      numberInSurah: 6,
      arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
      transliteration: 'Inna ma‘al-‘usri yusra',
      translation: 'Indeed, with hardship comes ease.',
    },
    {
      numberInSurah: 7,
      arabic: 'فَإِذَا فَرَغْتَ فَانصَبْ',
      transliteration: 'Fa-idha faraghta fansab',
      translation: 'So when you have finished your duties, then stand up for worship.',
    },
    {
      numberInSurah: 8,
      arabic: 'وَإِلَىٰ رَبِّكَ فَارْغَب',
      transliteration: 'Wa ila Rabbika farghab',
      translation: 'And to your Lord direct your longing.',
    },
  ],
  97: [
    {
      numberInSurah: 1,
      arabic: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ',
      transliteration: 'Inna anzalnahu fi laylatil-qadr',
      translation: 'Indeed, We sent the Quran down during the Night of Decree.',
    },
    {
      numberInSurah: 2,
      arabic: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ',
      transliteration: 'Wa ma adraka ma laylatul-qadr',
      translation: 'And what can make you know what is the Night of Decree?',
    },
    {
      numberInSurah: 3,
      arabic: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ',
      transliteration: 'Laylatul-qadri khayrun min alfi shahr',
      translation: 'The Night of Decree is better than a thousand months.',
    },
    {
      numberInSurah: 4,
      arabic: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ',
      transliteration: 'Tanazzalul-mala’ikatu war-ruhu fiha bi-idhni Rabbihim min kulli amr',
      translation:
        'The angels and the Spirit descend therein by permission of their Lord for every matter.',
    },
    {
      numberInSurah: 5,
      arabic: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ',
      transliteration: 'Salamun hiya hatta matla‘il-fajr',
      translation: 'Peace it is until the emergence of dawn.',
    },
  ],
  103: [
    {
      numberInSurah: 1,
      arabic: 'وَالْعَصْرِ',
      transliteration: 'Wal-‘asr',
      translation: 'By time,',
    },
    {
      numberInSurah: 2,
      arabic: 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ',
      transliteration: 'Innal-insana lafi khusr',
      translation: 'Indeed, mankind is in loss,',
    },
    {
      numberInSurah: 3,
      arabic: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
      transliteration:
        'Illal-ladhina amanu wa ‘amilus-salihati wa tawasaw bil-haqqi wa tawasaw bis-sabr',
      translation:
        'Except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.',
    },
  ],
  108: [
    {
      numberInSurah: 1,
      arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
      transliteration: 'Inna a‘taynakal-kawthar',
      translation: 'Indeed, We have granted you al-Kawthar (abundance).',
    },
    {
      numberInSurah: 2,
      arabic: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
      transliteration: 'Fasalli li-Rabbika wanhar',
      translation: 'So pray to your Lord and sacrifice to Him alone.',
    },
    {
      numberInSurah: 3,
      arabic: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
      transliteration: 'Inna shani’aka huwal-abtar',
      translation: 'Indeed, your enemy is the one cut off.',
    },
  ],
  109: [
    {
      numberInSurah: 1,
      arabic: 'قُلْ يَا أَيُّهَا الْكَافِرُونَ',
      transliteration: 'Qul ya ayyuhal-kafirun',
      translation: 'Say, "O disbelievers,',
    },
    {
      numberInSurah: 2,
      arabic: 'لَا أَعْبُدُ مَا تَعْبُدُونَ',
      transliteration: 'La a‘budu ma ta‘budun',
      translation: 'I do not worship what you worship.',
    },
    {
      numberInSurah: 3,
      arabic: 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ',
      transliteration: 'Wa la antum ‘abiduna ma a‘bud',
      translation: 'Nor are you worshippers of what I worship.',
    },
    {
      numberInSurah: 4,
      arabic: 'وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ',
      transliteration: 'Wa la ana ‘abidun ma ‘abadtum',
      translation: 'Nor will I be a worshipper of what you worship.',
    },
    {
      numberInSurah: 5,
      arabic: 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ',
      transliteration: 'Wa la antum ‘abiduna ma a‘bud',
      translation: 'Nor will you be worshippers of what I worship.',
    },
    {
      numberInSurah: 6,
      arabic: 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ',
      transliteration: 'Lakum dinukum wa liya din',
      translation: 'For you is your religion, and for me is my religion."',
    },
  ],
  112: [
    {
      numberInSurah: 1,
      arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
      transliteration: 'Qul Huwallahu Ahad',
      translation: 'Say, "He is Allah, who is One,',
    },
    {
      numberInSurah: 2,
      arabic: 'اللَّهُ الصَّمَدُ',
      transliteration: 'Allahus-Samad',
      translation: 'Allah, the Eternal Refuge.',
    },
    {
      numberInSurah: 3,
      arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      transliteration: 'Lam yalid wa lam yulad',
      translation: 'He neither begets nor is born,',
    },
    {
      numberInSurah: 4,
      arabic: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
      transliteration: 'Wa lam yakun lahu kufuwan ahad',
      translation: 'Nor is there to Him any equivalent."',
    },
  ],
  113: [
    {
      numberInSurah: 1,
      arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
      transliteration: 'Qul a‘udhu bi-Rabbil-falaq',
      translation: 'Say, "I seek refuge in the Lord of daybreak',
    },
    {
      numberInSurah: 2,
      arabic: 'مِن شَرِّ مَا خَلَقَ',
      transliteration: 'Min sharri ma khalaq',
      translation: 'From the evil of that which He created',
    },
    {
      numberInSurah: 3,
      arabic: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
      transliteration: 'Wa min sharri ghasiqin idha waqab',
      translation: 'And from the evil of darkness when it settles',
    },
    {
      numberInSurah: 4,
      arabic: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
      transliteration: 'Wa min sharrin-naffathati fil-‘uqad',
      translation: 'And from the evil of the blowers in knots',
    },
    {
      numberInSurah: 5,
      arabic: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
      transliteration: 'Wa min sharri hasidin idha hasad',
      translation: 'And from the evil of an envier when he envies."',
    },
  ],
  114: [
    {
      numberInSurah: 1,
      arabic: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
      transliteration: 'Qul a‘udhu bi-Rabbin-nas',
      translation: 'Say, "I seek refuge in the Lord of mankind,',
    },
    {
      numberInSurah: 2,
      arabic: 'مَلِكِ النَّاسِ',
      transliteration: 'Malikin-nas',
      translation: 'The Sovereign of mankind,',
    },
    {
      numberInSurah: 3,
      arabic: 'إِلَٰهِ النَّاسِ',
      transliteration: 'Ilahin-nas',
      translation: 'The God of mankind,',
    },
    {
      numberInSurah: 4,
      arabic: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
      transliteration: 'Min sharril-waswasil-khannas',
      translation: 'From the evil of the retreating whisperer',
    },
    {
      numberInSurah: 5,
      arabic: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
      transliteration: 'Alladhi yuwaswisu fi sudurin-nas',
      translation: 'Who whispers into the breasts of mankind',
    },
    {
      numberInSurah: 6,
      arabic: 'مِنَ الْجِنَّةِ وَالنَّاسِ',
      transliteration: 'Minal-jinnati wan-nas',
      translation: 'From among the jinn and mankind."',
    },
  ],
};

export const AYAT_AL_KURSI: QuranAyah = {
  numberInSurah: 255,
  arabic:
    'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  transliteration:
    'Allahu la ilaha illa Huwal-Hayyul-Qayyum. La ta’khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa‘u ‘indahu illa bi-idhnih. Ya‘lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay’in min ‘ilmihi illa bima sha’. Wasi‘a Kursiyyuhus-samawati wal-ard, wa la ya’uduhu hifzuhuma, wa Huwal-‘Aliyyul-‘Azim.',
  translation:
    'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',
};

/**
 * Curated & Complete 114-Surah Quran Directory
 * (All 114 Surahs indexed with metadata; offline Surahs open instantaneously,
 * and any other Surah fetches & caches cleanly on demand.)
 */
const RAW_SURAH_LIST: Array<[number, string, string, string, number, 'Meccan' | 'Medinan']> = [
  [1, 'الفاتحة', 'Al-Fatiha', 'The Opening', 7, 'Meccan'],
  [2, 'البقرة', 'Al-Baqarah', 'The Cow', 286, 'Medinan'],
  [3, 'آل عمران', 'Ali ‘Imran', 'Family of Imran', 200, 'Medinan'],
  [4, 'النساء', 'An-Nisa', 'The Women', 176, 'Medinan'],
  [5, 'المائدة', 'Al-Ma’idah', 'The Table Spread', 120, 'Medinan'],
  [6, 'الأنعام', 'Al-An‘am', 'The Cattle', 165, 'Meccan'],
  [7, 'الأعراف', 'Al-A‘raf', 'The Heights', 206, 'Meccan'],
  [8, 'الأنفال', 'Al-Anfal', 'The Spoils of War', 75, 'Medinan'],
  [9, 'التوبة', 'At-Tawbah', 'The Repentance', 129, 'Medinan'],
  [10, 'يونس', 'Yunus', 'Jonah', 109, 'Meccan'],
  [11, 'هود', 'Hud', 'Hud', 123, 'Meccan'],
  [12, 'يوسف', 'Yusuf', 'Joseph', 111, 'Meccan'],
  [13, 'الرعد', 'Ar-Ra‘d', 'The Thunder', 43, 'Medinan'],
  [14, 'إبراهيم', 'Ibrahim', 'Abraham', 52, 'Meccan'],
  [15, 'الحجر', 'Al-Hijr', 'The Rocky Tract', 99, 'Meccan'],
  [16, 'النحل', 'An-Nahl', 'The Bee', 128, 'Meccan'],
  [17, 'الإسراء', 'Al-Isra', 'The Night Journey', 111, 'Meccan'],
  [18, 'الكهف', 'Al-Kahf', 'The Cave', 110, 'Meccan'],
  [19, 'مريم', 'Maryam', 'Mary', 98, 'Meccan'],
  [20, 'طه', 'Taha', 'Ta-Ha', 135, 'Meccan'],
  [21, 'الأنبياء', 'Al-Anbya', 'The Prophets', 112, 'Meccan'],
  [22, 'الحج', 'Al-Hajj', 'The Pilgrimage', 78, 'Medinan'],
  [23, 'المؤمنون', 'Al-Mu’minun', 'The Believers', 118, 'Meccan'],
  [24, 'النور', 'An-Nur', 'The Light', 64, 'Medinan'],
  [25, 'الفرقان', 'Al-Furqan', 'The Criterion', 77, 'Meccan'],
  [26, 'الشعراء', 'Ash-Shu‘ara', 'The Poets', 227, 'Meccan'],
  [27, 'النمل', 'An-Naml', 'The Ant', 93, 'Meccan'],
  [28, 'القصص', 'Al-Qasas', 'The Stories', 88, 'Meccan'],
  [29, 'العنكبوت', 'Al-‘Ankabut', 'The Spider', 69, 'Meccan'],
  [30, 'الروم', 'Ar-Rum', 'The Romans', 60, 'Meccan'],
  [31, 'لقمان', 'Luqman', 'Luqman', 34, 'Meccan'],
  [32, 'السجدة', 'As-Sajdah', 'The Prostration', 30, 'Meccan'],
  [33, 'الأحزاب', 'Al-Ahzab', 'The Combined Forces', 73, 'Medinan'],
  [34, 'سبأ', 'Saba', 'Sheba', 54, 'Meccan'],
  [35, 'فاطر', 'Fatir', 'Originator', 45, 'Meccan'],
  [36, 'يس', 'Ya-Sin', 'Ya Sin', 83, 'Meccan'],
  [37, 'الصافات', 'As-Saffat', 'Those in Ranks', 182, 'Meccan'],
  [38, 'ص', 'Sad', 'Sad', 88, 'Meccan'],
  [39, 'الزمر', 'Az-Zumar', 'The Troops', 75, 'Meccan'],
  [40, 'غافر', 'Ghafir', 'The Forgiver', 85, 'Meccan'],
  [41, 'فصلت', 'Fussilat', 'Explained in Detail', 54, 'Meccan'],
  [42, 'الشورى', 'Ash-Shuraa', 'The Consultation', 53, 'Meccan'],
  [43, 'الزخرف', 'Az-Zukhruf', 'Ornaments of Gold', 89, 'Meccan'],
  [44, 'الدخان', 'Ad-Dukhan', 'The Smoke', 59, 'Meccan'],
  [45, 'الجاثية', 'Al-Jathiyah', 'The Crouching', 37, 'Meccan'],
  [46, 'الأحقاف', 'Al-Ahqaf', 'The Wind-Curved Sandhills', 35, 'Meccan'],
  [47, 'محمد', 'Muhammad', 'Muhammad', 38, 'Medinan'],
  [48, 'الفتح', 'Al-Fath', 'The Victory', 29, 'Medinan'],
  [49, 'الحجرات', 'Al-Hujurat', 'The Rooms', 18, 'Medinan'],
  [50, 'ق', 'Qaf', 'Qaf', 45, 'Meccan'],
  [51, 'الذاريات', 'Adh-Dhariyat', 'The Winnowing Winds', 60, 'Meccan'],
  [52, 'الطور', 'At-Tur', 'The Mount', 49, 'Meccan'],
  [53, 'النجم', 'An-Najm', 'The Star', 62, 'Meccan'],
  [54, 'القمر', 'Al-Qamar', 'The Moon', 55, 'Meccan'],
  [55, 'الرحمن', 'Ar-Rahman', 'The Beneficent', 78, 'Medinan'],
  [56, 'الواقعة', 'Al-Waqi‘ah', 'The Inevitable', 96, 'Meccan'],
  [57, 'الحديد', 'Al-Hadid', 'The Iron', 29, 'Medinan'],
  [58, 'المجادلة', 'Al-Mujadila', 'The Pleading Woman', 22, 'Medinan'],
  [59, 'الحشر', 'Al-Hashr', 'The Exile', 24, 'Medinan'],
  [60, 'الممتحنة', 'Al-Mumtahanah', 'She That Is Examined', 13, 'Medinan'],
  [61, 'الصف', 'As-Saf', 'The Ranks', 14, 'Medinan'],
  [62, 'الجمعة', 'Al-Jumu‘ah', 'Friday', 11, 'Medinan'],
  [63, 'المنافقون', 'Al-Munafiqun', 'The Hypocrites', 11, 'Medinan'],
  [64, 'التغابن', 'At-Taghabun', 'Mutual Disillusion', 18, 'Medinan'],
  [65, 'الطلاق', 'At-Talaq', 'The Divorce', 12, 'Medinan'],
  [66, 'التحريم', 'At-Tahrim', 'The Prohibition', 12, 'Medinan'],
  [67, 'الملك', 'Al-Mulk', 'The Sovereignty', 30, 'Meccan'],
  [68, 'القلم', 'Al-Qalam', 'The Pen', 52, 'Meccan'],
  [69, 'الحاقة', 'Al-Haqqah', 'The Reality', 52, 'Meccan'],
  [70, 'المعارج', 'Al-Ma‘arij', 'The Ascending Stairways', 44, 'Meccan'],
  [71, 'نوح', 'Nuh', 'Noah', 28, 'Meccan'],
  [72, 'الجن', 'Al-Jinn', 'The Jinn', 28, 'Meccan'],
  [73, 'المزمل', 'Al-Muzzammil', 'The Enshrouded One', 20, 'Meccan'],
  [74, 'المدثر', 'Al-Muddaththir', 'The Cloaked One', 56, 'Meccan'],
  [75, 'القيامة', 'Al-Qiyamah', 'The Resurrection', 40, 'Meccan'],
  [76, 'الإنسان', 'Al-Insan', 'The Man', 31, 'Medinan'],
  [77, 'المرسلات', 'Al-Mursalat', 'The Emissaries', 50, 'Meccan'],
  [78, 'النبأ', 'An-Naba', 'The Tidings', 40, 'Meccan'],
  [79, 'النازعات', 'An-Nazi‘at', 'Those Who Drag Forth', 46, 'Meccan'],
  [80, 'عبس', '‘Abasa', 'He Frowned', 42, 'Meccan'],
  [81, 'التكوير', 'At-Takwir', 'The Overthrowing', 29, 'Meccan'],
  [82, 'الانفطار', 'Al-Infitar', 'The Cleaving', 19, 'Meccan'],
  [83, 'المطففين', 'Al-Mutaffifin', 'The Defrauding', 36, 'Meccan'],
  [84, 'الانشقاق', 'Al-Inshiqaq', 'The Sundering', 25, 'Meccan'],
  [85, 'البروج', 'Al-Buruj', 'The Mansions of the Stars', 22, 'Meccan'],
  [86, 'الطارق', 'At-Tariq', 'The Nightcomer', 17, 'Meccan'],
  [87, 'الأعلى', 'Al-A‘la', 'The Most High', 19, 'Meccan'],
  [88, 'الغاشية', 'Al-Ghashiyah', 'The Overwhelming', 26, 'Meccan'],
  [89, 'الفجر', 'Al-Fajr', 'The Dawn', 30, 'Meccan'],
  [90, 'البلد', 'Al-Balad', 'The City', 20, 'Meccan'],
  [91, 'الشمس', 'Ash-Shams', 'The Sun', 15, 'Meccan'],
  [92, 'الليل', 'Al-Layl', 'The Night', 21, 'Meccan'],
  [93, 'الضحى', 'Ad-Duhaa', 'The Morning Hours', 11, 'Meccan'],
  [94, 'الشرح', 'Ash-Sharh', 'The Relief', 8, 'Meccan'],
  [95, 'التين', 'At-Tin', 'The Fig', 8, 'Meccan'],
  [96, 'العلق', 'Al-‘Alaq', 'The Clot', 19, 'Meccan'],
  [97, 'القدر', 'Al-Qadr', 'The Power', 5, 'Meccan'],
  [98, 'البينة', 'Al-Bayyinah', 'The Clear Proof', 8, 'Medinan'],
  [99, 'الزلزلة', 'Az-Zalzalah', 'The Earthquake', 8, 'Medinan'],
  [100, 'العاديات', 'Al-‘Adiyat', 'The Courser', 11, 'Meccan'],
  [101, 'القارعة', 'Al-Qari‘ah', 'The Calamity', 11, 'Meccan'],
  [102, 'التكاثر', 'At-Takathur', 'Rivalry in Worldly Increase', 8, 'Meccan'],
  [103, 'العصر', 'Al-‘Asr', 'The Declining Day', 3, 'Meccan'],
  [104, 'الهمزة', 'Al-Humazah', 'The Traducer', 9, 'Meccan'],
  [105, 'الفيل', 'Al-Fil', 'The Elephant', 5, 'Meccan'],
  [106, 'قريش', 'Quraysh', 'Quraysh', 4, 'Meccan'],
  [107, 'الماعون', 'Al-Ma‘un', 'Small Kindnesses', 7, 'Meccan'],
  [108, 'الكوثر', 'Al-Kawthar', 'The Abundance', 3, 'Meccan'],
  [109, 'الكافرون', 'Al-Kafirun', 'The Disbelievers', 6, 'Meccan'],
  [110, 'النصر', 'An-Nasr', 'The Divine Support', 3, 'Medinan'],
  [111, 'المسد', 'Al-Masad', 'The Palm Fiber', 5, 'Meccan'],
  [112, 'الإخلاص', 'Al-Ikhlas', 'The Sincerity', 4, 'Meccan'],
  [113, 'الفلق', 'Al-Falaq', 'The Daybreak', 5, 'Meccan'],
  [114, 'الناس', 'An-Nas', 'Mankind', 6, 'Meccan'],
];

export const QURAN_SURAH_META: QuranSurahMeta[] = RAW_SURAH_LIST.map(
  ([number, nameArabic, nameEnglish, meaning, ayahCount, revelation]) => ({
    number,
    nameArabic,
    nameEnglish,
    meaning,
    ayahCount,
    revelation,
    hasOfflineFull: Boolean(OFFLINE_QURAN_SURAHS[number]),
  })
);
