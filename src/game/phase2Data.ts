import {
  CourierGearItem,
  HomeUpgradeItem,
  MallFoodItem,
  ScenicLandmark,
} from './types';

export const MALL_FOOD_MENU: MallFoodItem[] = [
  {
    id: 'antalya_piyaz',
    name: 'Tahinli Antalya Piyazı & Şiş Köfte',
    restaurant: '07 Akdeniz Köftecisi (AVM Yemek Katı)',
    subtitle: 'Meşhur tahinli piyaz, ızgara şiş köfte ve yayık ayran',
    priceTL: 165,
    hungerGain: 75,
    thirstGain: 45,
    energyGain: 25,
  },
  {
    id: 'iskender_menu',
    name: 'Tereyağlı İskender Kebap & Şıra',
    restaurant: 'Toros Kebap Salonu',
    subtitle: 'Odun ateşinde döner, tereyağlı pide ve soğuk üzüm şırası',
    priceTL: 210,
    hungerGain: 90,
    thirstGain: 50,
    energyGain: 30,
  },
  {
    id: 'yanik_dondurma',
    name: 'Korkuteli Yanık Keçi Dondurması & Limonata',
    restaurant: 'Akdeniz Pastanesi',
    subtitle: 'Geleneksel yanık süt aromalı dondurma ve taze naneli limonata',
    priceTL: 95,
    hungerGain: 30,
    thirstGain: 75,
    energyGain: 20,
  },
  {
    id: 'akdeniz_kahve',
    name: 'Çifte Kavrulmuş Türk Kahvesi & Baklava',
    restaurant: 'Kaleiçi Kahve Dünyası',
    subtitle: 'Yorgunluğu anında alan duble kahve ve fıstıklı baklava',
    priceTL: 110,
    hungerGain: 25,
    thirstGain: 35,
    energyGain: 55,
  },
];

export const COURIER_GEAR_ITEMS: CourierGearItem[] = [
  {
    id: 'pro_thermal_bag',
    name: '07 Pro Karbon Termal Kurye Çantası',
    storeName: 'TeknoAkdeniz & Kurye Ekipman (AVM 1. Kat)',
    subtitle: 'Sıcak yemek ve kırılgan paketlerde +%15 koruma ve +%10 bahşiş bonusu sağlar.',
    priceTL: 1450,
    tipBonusPct: 10,
    fragilityBonusPct: 15,
  },
  {
    id: 'smart_gps_glasses',
    name: 'Akıllı HUD Kurye & Sürücü Gözlüğü',
    storeName: 'TeknoAkdeniz & Kurye Ekipman (AVM 1. Kat)',
    subtitle: 'Teslimat hızını ve müşteri memnuniyetini artırarak tüm işlerde +%12 ekstra kazanç sağlar.',
    priceTL: 2200,
    tipBonusPct: 12,
    fragilityBonusPct: 5,
  },
  {
    id: 'fast_powerbank',
    name: 'Endüstriyel Powerbank & Gidon/Torpido Şarj Kiti',
    storeName: 'TeknoAkdeniz & Kurye Ekipman (AVM 1. Kat)',
    subtitle: 'Kesintisiz navigasyon ve tüm teslimatlarda +%8 hızlı teslimat primi kazandırır.',
    priceTL: 950,
    tipBonusPct: 8,
    fragilityBonusPct: 0,
  },
];

export const HOME_UPGRADE_ITEMS: HomeUpgradeItem[] = [
  {
    id: 'ortho_bed_ac',
    name: 'Ortopedik Yatak & Inverter Klima Paketi',
    storeName: 'Akdeniz Ev & Dekorasyon Mağazası',
    subtitle: 'Antalya sıcağında derin uyku! Evde uyuduğunda sabah +%25 filo primi kazandırır.',
    priceTL: 2800,
    perkDescription: 'Evde her uyuduğunda enerjin %100 olur + sabah +350 ₺ dinçlik primi verir.',
  },
  {
    id: 'espresso_minibar',
    name: 'Ankastre Espresso Makinesi & Dolu Mini Bar',
    storeName: 'Akdeniz Ev & Dekorasyon Mağazası',
    subtitle: 'Evinde uyandığında Açlık ve Susuzluk otomatik olarak %100 dolu başlar!',
    priceTL: 1950,
    perkDescription: 'Evde uyuduktan sonra açlık ve susuzluk %100 yenilenir.',
  },
  {
    id: 'smart_fiber_office',
    name: 'Akıllı Ev Otomasyonu & Fiber Lojistik Köşesi',
    storeName: 'Akdeniz Ev & Dekorasyon Mağazası',
    subtitle: 'Şirketindeki kiralık filo şoförlerinin dakikalık pasif gelirini kalıcı olarak +%25 artırır.',
    priceTL: 3600,
    perkDescription: 'Kiralanan kurye şoförlerinin pasif geliri +%25 artar.',
  },
];

export const SCENIC_LANDMARKS: ScenicLandmark[] = [
  {
    id: 'kaleici_marina',
    name: 'Kaleiçi Yat Limanı & Mermerli İskelesi',
    shortTitle: 'Yat Limanı',
    district: 'kaleici',
    description: 'Tarihi taş mendirek, ahşap iskeleler ve Akdeniz gezi tekneleri.',
    x: 55,
    z: 595,
  },
  {
    id: 'konyaalti_varyant',
    name: 'Konyaaltı Varyant Seyir Terası',
    shortTitle: 'Varyant Seyir',
    district: 'konyaalti',
    description: 'Konyaaltı sahilini ve Beydağları silüetini tepeden gören ikonik seyir terası.',
    x: -165,
    z: 582,
  },
  {
    id: 'duden_selalesi',
    name: 'Kepez Düden Şelalesi Tabiat Parkı',
    shortTitle: 'Düden Şelalesi',
    district: 'kepez',
    description: 'Falezlerden dökülen serin şelale suları, ahşap köprü ve çam korusu.',
    x: 305,
    z: -265,
  },
];

export const MALL_SHIFT_PAY_TL = 480;
export const MALL_SHIFT_XP = 35;
