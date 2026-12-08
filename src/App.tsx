import { acceptUndergroundJob, finishUndergroundJob, failUndergroundJob, tickUnderground, UNDERGROUND_STOPS } from './game/jobs/underground';
import { POLICE_EVENT, POLICE_STATION, UNDERGROUND_DEALER, performPoliceCheck, payOutstandingFines, issuePermit, acquireWeapon, buyContraband, sellContraband, consumeContraband } from './game/interactions/security';
import { HOSPITAL } from './game/buildings/hospital';
import { ACCIDENT_EVENT, applyAccident, requestEmergencyCare, type AccidentEvent } from './game/interactions/accidents';
import { addPost, toggleLike, commentOnPost, deletePost, toggleLive, tickLive } from './game/phone/social';
import { addContact, removeContact } from './game/phone/contacts';
import { buyToBackpack, consumeBackpackProduct, moveInventoryItem, type InventoryContainer, type InventoryItemId } from './game/inventory/inventory';
import type { OuterDistrict } from './game/districts/outerDistrictsData';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CourierTablet } from './components/CourierTablet';
import { DrivingHUD } from './components/DrivingHUD';
import { FullAntalyaMapModal } from './components/Minimap';
import { RealEstateModal } from './components/RealEstateModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopCatalogModal } from './components/ShopCatalogModal';
import { AutoShowroomModal, SanayiWorkshopModal } from './components/ShowroomAndSanayiModals';
import { MallInteriorModal } from './components/Phase2Modals';
import { Phase3RegionalModal } from './components/Phase3Modals';
import { TitleScreen } from './components/TitleScreen';
import { AntalyaViewport, AntalyaViewportHandle } from './game/AntalyaViewport';
import { soundEngine } from './game/audio';
import {
  AUTO_SHOWROOM,
  REAL_ESTATE_OFFICE,
  SANAYI_WORKSHOP,
  SHOP_PRODUCTS,
  WINDOW_TINT_PALETTE,
} from './game/antalyaData';
import { DOGU_GARAJI_COMPLEX } from './game/buildings/buildingsData';
import {
  applyForCareer,
  applyTrafficFine,
  applyVehicleWear,
  buyOrSelectVehicle,
  buyOrSelectVehicleAtGallery,
  buyShopProduct,
  claimMissionReward,
  completeDeliveryInState,
  consumeHeldItem,
  createInitialCompanyState,
  formatMoneyTL,
  generateJobOffers,
  getPassiveIncomePerMinute,
  getVehicleStats,
  hireDriver,
  isMotorcycle,
  loadSavedCompanyState,
  loadSavedSettings,
  negotiateApartmentRent,
  negotiateGalleryVehicle,
  performSanayiShopService,
  purchaseUpgrade,
  refuelVehicle,
  rentApartment,
  repairVehicleAtSanayi,
  saveCompanyState,
  saveSettings,
  setVehicleCustomPaint,
  setVehicleCustomPlate,
  setVehicleCustomRim,
  setVehicleCustomTint,
  sleepInApartment,
  stepSurvivalNeeds,
  takeHighwayRestBreak,
  unlockDistrict,
  washVehicleAtSanayi,
  workShopShift,
  buyCourierGear,
  buyHighwayRestSpecialty,
  buyHomeUpgrade,
  buyMallFoodItem,
  completeRegionalHighwayContract,
  refuelAtHighwayTerminal,
  startRegionalHighwayContract,
  unlockIntercityFleetRoute,
  workMallShift,
} from './game/rules';
import {
  ActiveDelivery,
  ApartmentListing,
  AutoShowroomLocation,
  CameraMode,
  CareerDefinition,
  CareerId,
  CompanyState,
  ControlInputs,
  CourierGearId,
  DeliveryJob,
  DistrictId,
  GameScreenState,
  GameSettings,
  HeldItemId,
  HighwaySpecialtyId,
  HomeUpgradeId,
  IntercityRouteId,
  LiveTelemetry,
  MallDefinition,
  MallFoodItemId,
  OuterDistrictHub,
  OuterHubId,
  PoiLocation,
  RegionalContractId,
  SanayiShopId,
  SanayiWorkshopLocation,
  ScenicLandmark,
  ShopDefinition,
  ShopId,
  TabletTab,
  UpgradeKey,
  VehicleId,
  WindowTintId,
} from './game/types';

const INITIAL_TELEMETRY: LiveTelemetry = {
  x: -2.8,
  z: 18,
  heading: Math.PI,
  speedKmh: 0,
  speedLimitKmh: 50,
  fuelL: 45,
  fuelCapacityL: 45,
  district: 'muratpasa',
  currentStreet: 'CUMHURİYET CD.',
  nearFuelStation: false,
  nearTargetZone: false,
  nearCareerBranchId: null,
  nearCareerBranchName: null,
  nearShopId: null,
  nearShopName: null,
  insideShopId: null,
  insideShopName: null,
  nearInteriorZone: null,
  nearRealEstateOffice: false,
  nearApartmentId: null,
  nearApartmentName: null,
  insideApartmentId: null,
  insideApartmentName: null,
  nearApartmentZone: null,
  nearClosedNotice: null,
  nearHighwayExit: null,
  nearMallName: null,
  insideMallId: null,
  insideMallName: null,
  nearOuterHubId: null,
  nearOuterHubName: null,
  nearAutoShowroom: false,
  insideAutoShowroom: false,
  nearGalleryId: null,
  nearShowroomVehicleId: null,
  nearSanayiWorkshop: false,
  insideSanayiWorkshop: false,
  nearSanayiComplexId: null,
  nearSanayiZone: null,
  nearHighwayRestStop: null,
  isOnFoot: false,
  nearVehicle: true,
  carryingPackage: false,
  isRaining: false,
  trafficSignalNS: 'green',
  trafficSignalEW: 'red',
  timeOfDayHours: 13.08,
  distanceToTargetM: 0,
  gear: 0,
  rpm: 0.9,
  headlightsOn: false,
  wipersOn: false,
  isSprinting: false,
  guidance: {
    streetName: 'CUMHURİYET CD.',
    distanceM: 0,
    direction: 'straight',
    label: 'Serbest sürüş',
  },
  routePoints: [],
};

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [company, setCompany] = useState<CompanyState>(() => loadSavedCompanyState());
  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [screenState, setScreenState] = useState<GameScreenState>(
    autostart ? 'playing' : 'title'
  );
  const [tabletOpen, setTabletOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [shopModal, setShopModal] = useState<{
    shopId: ShopId;
    zone: 'shelf' | 'cashier';
  } | null>(null);
  const [realEstateOpen, setRealEstateOpen] = useState(false);
  const [showroomModal, setShowroomModal] = useState<{
    open: boolean;
    initialVehicleId?: VehicleId;
    galleryId?: string | null;
  }>({ open: false });
  const [sanayiModal, setSanayiModal] = useState<{
    open: boolean;
    initialZone?: 'ekspertiz' | 'boya_modifiye' | 'yikama' | 'dukkanlar';
    complexId?: string | null;
  }>({ open: false });
  const [mallModalId, setMallModalId] = useState<string | null>(() =>
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('openMall') : null
  );
  const [phase3Modal, setPhase3Modal] = useState<{
    open: boolean;
    hubId: OuterHubId | null;
  }>(() => {
    const qHub =
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('openHub') as OuterHubId | null)
        : null;
    return { open: Boolean(qHub), hubId: qHub };
  });
  const [branchWaypoint, setBranchWaypoint] = useState<{
    name: string;
    x: number;
    z: number;
  } | null>(null);
  const [tabletTab, setTabletTab] = useState<TabletTab>('home');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [jobSeed, setJobSeed] = useState(1);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>(() => ({
    ...INITIAL_TELEMETRY,
    fuelL: loadSavedCompanyState().currentFuelL,
  }));
  const [toast, setToast] = useState<{ title: string; subtitle?: string } | null>(null);

  const touchInputsRef = useRef<ControlInputs>({
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
  });
  const viewportCtrlRef = useRef<AntalyaViewportHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync game state to body[data-state] for testability & accessibility
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist company progress and settings automatically to localStorage
  useEffect(() => {
    saveCompanyState(company);
  }, [company]);

  useEffect(() => {
    saveSettings(settings);
    soundEngine.setMuted(settings.muted);
    soundEngine.setRadioStation(settings.radioStation);
  }, [settings]);

  useEffect(() => {
    soundEngine.setRaining(screenState === 'playing' && telemetry.isRaining);
  }, [screenState, telemetry.isRaining]);

  const showToast = useCallback((title: string, subtitle?: string) => {
    setToast({ title, subtitle });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    const onAccident = (event: Event) => {
      const detail = (event as CustomEvent<AccidentEvent>).detail;
      if (!detail || (detail.type !== 'pedestrian' && detail.type !== 'player')) return;
      setCompany(prev => applyAccident(prev, detail));
      showToast(detail.type === 'pedestrian' ? 'Yaya Kazası' : 'Trafik Kazası', detail.type === 'pedestrian' ? 'Ceza ve kaza kaydı işlendi.' : 'Yaralandın; sağlık durumunu kontrol et.');
    };
    window.addEventListener(ACCIDENT_EVENT, onAccident);
    return () => window.removeEventListener(ACCIDENT_EVENT, onAccident);
  }, [showToast]);

  useEffect(() => {
    const onPoliceCheck = () => {
      setCompany(prev => performPoliceCheck(prev).state);
      showToast('Polis GBT sorgulaması', 'Sorgu ve olası arama sonucu Asayiş uygulamasına işlendi.');
    };
    window.addEventListener(POLICE_EVENT, onPoliceCheck);
    return () => window.removeEventListener(POLICE_EVENT, onPoliceCheck);
  }, [showToast]);

  const vehicleStats = useMemo(() => getVehicleStats(company), [company]);
  const hiredDriversCount = useMemo(
    () => company.drivers.filter((d) => d.hired).length,
    [company.drivers]
  );

  const jobOffers = useMemo(
    () =>
      generateJobOffers(company, { x: telemetry.x, z: telemetry.z }, jobSeed),
    // Refresh offers when career/district/vehicle/seed changes, not every frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      company.activeCareer,
      company.unlockedDistricts.length,
      company.activeVehicleId,
      company.totalDeliveries,
      jobSeed,
    ]
  );

  // Start unemployed without a forced delivery; if returning with an active career, leave free to pick jobs
  const [activeDelivery, setActiveDelivery] = useState<ActiveDelivery | null>(null);

  // Delivery countdown + smooth Mediterranean day-night clock + survival needs + hired AI driver passive income tick (1Hz)
  useEffect(() => {
    if (screenState !== 'playing') return;
    const isMenuPaused =
      tabletOpen ||
      settingsOpen ||
      fullMapOpen ||
      Boolean(shopModal) ||
      realEstateOpen ||
      showroomModal.open ||
      sanayiModal.open ||
      Boolean(mallModalId) ||
      phase3Modal.open;
    const interval = window.setInterval(() => {
      if (!isMenuPaused) {
        setActiveDelivery((prev) => {
          if (!prev) return null;
          return { ...prev, remainingSec: Math.max(0, prev.remainingSec - 1) };
        });
      }

      setCompany((prev) => {
        const passivePerMin = getPassiveIncomePerMinute(prev);
        const tickIncome = passivePerMin / 60;
        const needs = isMenuPaused
          ? { hunger: prev.hunger, thirst: prev.thirst, energy: prev.energy }
          : stepSurvivalNeeds(prev.hunger, prev.thirst, 1, telemetry.isSprinting, prev.energy);
        const live = isMenuPaused ? { social: prev.social, income: 0 } : tickLive(prev.social);
        const next = {
          ...prev,
          social: live.social,
          money: prev.money + tickIncome + live.income,
          totalEarnings: prev.totalEarnings + tickIncome + live.income,
          gameClockMinutes: (prev.gameClockMinutes + 0.65) % 1440,
          hunger: needs.hunger,
          thirst: needs.thirst,
          energy: needs.energy,
        };
        return isMenuPaused ? next : tickUnderground(next);
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    screenState,
    tabletOpen,
    settingsOpen,
    fullMapOpen,
    shopModal,
    realEstateOpen,
    showroomModal.open,
    sanayiModal.open,
    mallModalId,
    phase3Modal.open,
    telemetry.isSprinting,
  ]);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setScreenState('playing');
  }, []);

  const handleToggleTablet = useCallback(() => {
    soundEngine.playClick();
    setSettingsOpen(false);
    setFullMapOpen(false);
    setRealEstateOpen(false);
    setShowroomModal({ open: false });
    setSanayiModal({ open: false });
    setTabletOpen((prev) => {
      if (!prev) setTabletTab('home');
      return !prev;
    });
  }, []);

  const handleToggleFullMap = useCallback(() => {
    soundEngine.playClick();
    setSettingsOpen(false);
    setTabletOpen(false);
    setRealEstateOpen(false);
    setShowroomModal({ open: false });
    setSanayiModal({ open: false });
    setFullMapOpen((prev) => !prev);
  }, []);

  const handleTogglePause = useCallback(() => {
    soundEngine.playClick();
    if (showroomModal.open) {
      setShowroomModal({ open: false });
      return;
    }
    if (sanayiModal.open) {
      setSanayiModal({ open: false });
      return;
    }
    if (mallModalId) {
      setMallModalId(null);
      return;
    }
    if (realEstateOpen) {
      setRealEstateOpen(false);
      return;
    }
    if (shopModal) {
      setShopModal(null);
      return;
    }
    if (fullMapOpen) {
      setFullMapOpen(false);
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    if (tabletOpen) {
      setTabletOpen(false);
      return;
    }
    setScreenState((prev) => (prev === 'playing' ? 'paused' : 'playing'));
  }, [
    showroomModal.open,
    sanayiModal.open,
    mallModalId,
    realEstateOpen,
    shopModal,
    fullMapOpen,
    settingsOpen,
    tabletOpen,
  ]);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleCycleCamera = useCallback(() => {
    soundEngine.playClick();
    setCameraMode((prev) =>
      prev === 'chase'
        ? 'pov'
        : prev === 'pov'
        ? 'hood'
        : prev === 'hood'
        ? 'far'
        : 'chase'
    );
  }, []);

  const handleFuelChange = useCallback((fuelL: number) => {
    setCompany((prev) =>
      Math.abs(prev.currentFuelL - fuelL) > 0.6
        ? { ...prev, currentFuelL: fuelL }
        : prev
    );
  }, []);

  const handleCargoDamage = useCallback(
    (damagePct: number) => {
      setActiveDelivery((prev) => {
        if (!prev) return null;
        const nextIntegrity = Math.max(25, prev.cargoIntegrity - damagePct);
        return { ...prev, cargoIntegrity: nextIntegrity };
      });
      showToast('Çarpışma! Kargo hasar aldı', `-%${damagePct} kargo koruması`);
    },
    [showToast]
  );

  const handleReachTarget = useCallback(() => {
    setActiveDelivery((prev) => {
      if (!prev) return null;

      if (prev.phase === 'pickup') {
        soundEngine.playPickup();
        showToast(
          'Kargo Yüklendi!',
          `Hedef: ${prev.job.stops[0].name} (${prev.job.stops[0].address})`
        );
        return { ...prev, phase: 'dropoff', currentStopIndex: 0 };
      }

      // Dropoff phase
      const nextIdx = prev.currentStopIndex + 1;
      if (nextIdx < prev.job.stops.length) {
        soundEngine.playPickup();
        showToast(
          `Durak ${nextIdx}/${prev.job.stops.length} Teslim Edildi`,
          `Sıradaki: ${prev.job.stops[nextIdx].name}`
        );
        return { ...prev, currentStopIndex: nextIdx };
      }

      // Final stop completed!
      soundEngine.playDeliveryComplete();
      setCompany((cPrev) => {
        const { nextState, payout } = completeDeliveryInState(cPrev, prev);
        showToast(
          `Teslimat Tamamlandı! +${formatMoneyTL(payout.total)}`,
          payout.expressBonus > 0
            ? `Ekspres bonusu (+${formatMoneyTL(payout.expressBonus)}) dahil · +${payout.xpEarned} XP`
            : `+${payout.xpEarned} XP kazanıldı`
        );
        return nextState;
      });
      setJobSeed((s) => s + 1);
      return null;
    });
  }, [showToast]);

  const handleAcceptJob = useCallback(
    (job: DeliveryJob) => {
      if (company.underground.active) { showToast('Sipariş alınamadı', 'Önce aktif yeraltı işini tamamla veya iptal et.'); return; }
      soundEngine.playPickup();
      setBranchWaypoint(null);
      setActiveDelivery({
        job,
        phase: 'pickup',
        currentStopIndex: 0,
        remainingSec: job.timeLimitSec,
        cargoIntegrity: 100,
        startedAtMs: Date.now(),
      });
      setTabletOpen(false);
      showToast('Sipariş Alındı!', `Alım noktası: ${job.pickup.name}`);
    },
    [showToast, company.underground.active]
  );

  const handleApplyCareer = useCallback(
    (careerId: Exclude<CareerId, 'unemployed'>, viaBranch: boolean = false) => {
      if (company.activeCareer === careerId) return;
      setCompany((prev) => {
        const res = applyForCareer(prev, careerId, viaBranch);
        if (!res.ok) return prev;
        soundEngine.playDeliveryComplete();
        showToast(
          viaBranch ? 'Şubeden İşe Alındın! (+150 ₺)' : 'İşe Alındın!',
          `${res.careerTitle} aktif — İşler uygulamasından görev seçebilirsin.`
        );
        return res.nextState;
      });
      setBranchWaypoint(null);
      setJobSeed((s) => s + 1);
      setTabletTab('jobs');
    },
    [company.activeCareer, showToast]
  );

  const handleNavigateToBranch = useCallback(
    (branch: CareerDefinition) => {
      soundEngine.playClick();
      setBranchWaypoint({ name: branch.branchName, x: branch.x, z: branch.z });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast(
        'Şube Rotası Oluşturuldu',
        `${branch.branchName} · Kapıda başvur +150 ₺ bonus`
      );
    },
    [showToast]
  );

  const handleNavigateToShop = useCallback(
    (shop: ShopDefinition) => {
      soundEngine.playClick();
      setBranchWaypoint({ name: shop.name, x: shop.x, z: shop.z });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast(
        'Market Rotası Oluşturuldu',
        `${shop.name} · Kapıdan doğrudan yürüyerek gir`
      );
    },
    [showToast]
  );

  const handleNavigateToFuel = useCallback((fuel: PoiLocation) => {
    soundEngine.playClick();
    setBranchWaypoint({ name: fuel.name, x: fuel.x, z: fuel.z });
    setTabletOpen(false); setFullMapOpen(false);
    showToast('Benzinlik rotası oluşturuldu', fuel.name);
  }, [showToast]);

  const handleNavigateToMall = useCallback(
    (mall: MallDefinition) => {
      soundEngine.playClick();
      setBranchWaypoint({ name: mall.name, x: mall.x, z: mall.z });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast('AVM Rotası Oluşturuldu', `${mall.name} · ${mall.address}`);
    },
    [showToast]
  );

  const handleNavigateToLandmark = useCallback(
    (lm: ScenicLandmark) => {
      soundEngine.playClick();
      setBranchWaypoint({ name: lm.name, x: lm.x, z: lm.z });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast('Turistik Nokta Rotası Oluşturuldu', `${lm.name} · ${lm.description}`);
    },
    [showToast]
  );

  const handleOpenMallModal = useCallback((mallId: string) => {
    soundEngine.playClick();
    setTabletOpen(false);
    setFullMapOpen(false);
    setRealEstateOpen(false);
    setShowroomModal({ open: false });
    setSanayiModal({ open: false });
    setMallModalId(mallId);
  }, []);

  const handleBuyMallFood = useCallback(
    (foodId: MallFoodItemId) => {
      setCompany((prev) => {
        const res = buyMallFoodItem(prev, foodId);
        if (!res.ok) {
          showToast('Sipariş Verilemedi', res.reason);
          return prev;
        }
        soundEngine.playPickup();
        showToast(
          `${res.foodName ?? 'Menü'} Afiyet Olsun!`,
          `AVM Yemek Katı · Enerji, tokluk ve su yenilendi.`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleBuyCourierGear = useCallback(
    (gearId: CourierGearId) => {
      setCompany((prev) => {
        const res = buyCourierGear(prev, gearId);
        if (!res.ok) {
          showToast('Ekipman Alınamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `${res.gearName ?? 'Ekipman'} Çantana Eklendi!`,
          'Teslimat bahşişi ve kırılgan yük koruması bonusun kalıcı olarak arttı!'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleBuyHomeUpgrade = useCallback(
    (upgradeId: HomeUpgradeId) => {
      setCompany((prev) => {
        const res = buyHomeUpgrade(prev, upgradeId);
        if (!res.ok) {
          showToast('Ev Eşyası Alınamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `${res.upgradeName ?? 'Ev Eşyası'} Dairene Kuruldu!`,
          'Sabah dinlenme ve filo pasif gelir bonusu aktif!'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleWorkMallShift = useCallback(
    (mallId: string) => {
      setCompany((prev) => {
        const res = workMallShift(prev, mallId);
        soundEngine.playDeliveryComplete();
        showToast(
          `AVM Vardiyası Tamamlandı! +${formatMoneyTL(res.payTL)}`,
          `${res.mallName} · +${res.xpEarned} XP kazanıldı`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleOpenPhase3Modal = useCallback((hubId: OuterHubId | null = null) => {
    soundEngine.playClick();
    setPhase3Modal({ open: true, hubId });
  }, []);

  const handleNavigateToOuterHub = useCallback(
    (hub: OuterDistrictHub) => {
      soundEngine.playClick();
      setBranchWaypoint({ name: hub.name, x: hub.x, z: hub.z });
      setFullMapOpen(false);
      setPhase3Modal({ open: false, hubId: null });
      showToast(
        `${hub.corridorCode} · ${hub.shortTitle} Otoyol GPS Kuruldu`,
        `${hub.coveredDistricts} yönüne otoyol rotası çizildi!`
      );
    },
    [showToast]
  );

  const handleNavigateToDistrict = useCallback((district: OuterDistrict) => {
    soundEngine.playClick();
    setBranchWaypoint({ name: district.name, x: district.x, z: district.z });
    setFullMapOpen(false);
    showToast(`${district.name} rotası oluşturuldu`, `${district.landmark} · Ücretsiz açık bölge`);
  }, [showToast]);

  const handleStartRegionalContract = useCallback(
    (contractId: RegionalContractId) => {
      setCompany((prev) => {
        const res = startRegionalHighwayContract(prev, contractId);
        if (!res.ok || !res.contract) {
          showToast('Dış İlçe Seferi Başlatılamadı', res.reason);
          return prev;
        }
        soundEngine.playPickup();
        setBranchWaypoint({
          name: res.contract.destinationName,
          x: res.contract.targetX,
          z: res.contract.targetZ,
        });
        showToast(
          `Dış İlçe Seferi Başladı: ${res.contract.title}`,
          `${res.contract.destinationName} yönüne otoyol GPS rotası kuruldu!`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleCompleteRegionalContract = useCallback(() => {
    setCompany((prev) => {
      const res = completeRegionalHighwayContract(prev);
      if (!res.ok) {
        showToast('Dış İlçe Seferi Tamamlanamadı', res.reason);
        return prev;
      }
      soundEngine.playDeliveryComplete();
      setBranchWaypoint(null);
      showToast(
        `Dış İlçe Seferi Tamamlandı! +${formatMoneyTL(res.payoutTL)}`,
        `${res.contractTitle} · +${res.xpEarned} XP kazanıldı`
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleBuyHighwaySpecialty = useCallback(
    (specialtyId: HighwaySpecialtyId) => {
      setCompany((prev) => {
        const res = buyHighwayRestSpecialty(prev, specialtyId);
        if (!res.ok) {
          showToast('Mola Siparişi Verilemedi', res.reason);
          return prev;
        }
        soundEngine.playPickup();
        showToast(
          `${res.specialtyName ?? 'Yöresel Menü'} Afiyet Olsun!`,
          `-${formatMoneyTL(res.costTL)} · Tokluk, susuzluk ve enerjin yenilendi!`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleUnlockIntercityRoute = useCallback(
    (routeId: IntercityRouteId) => {
      setCompany((prev) => {
        const res = unlockIntercityFleetRoute(prev, routeId);
        if (!res.ok) {
          showToast('Şehirlerarası Hat Açılamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `${res.routeName ?? 'Şehirlerarası Hat'} Aktif!`,
          `+${formatMoneyTL(res.passiveGainTL)}/dk kalıcı şehirlerarası filo geliri eklendi!`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleRefuelAtHighwayTerminal = useCallback(() => {
    setCompany((prev) => {
      const res = refuelAtHighwayTerminal(prev);
      if (!res.ok) {
        showToast('Otoyol Yakıt İkmali Yapılamadı', res.reason);
        return prev;
      }
      soundEngine.playPickup();
      viewportCtrlRef.current?.setFuel(res.nextState.currentFuelL);
      showToast(
        `İndirimli Otoyol Yakıtı Alındı! (+${res.addedLiters} L)`,
        `-%25 Lojistik İndirimi · -${formatMoneyTL(res.costTL)}`
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleOpenShopModal = useCallback((shopId: ShopId, zone: 'shelf' | 'cashier') => {
    soundEngine.playClick();
    setBranchWaypoint(null);
    setShopModal({ shopId, zone });
  }, []);

  const handleBuyShopProduct = useCallback(
    (productId: HeldItemId) => {
      const item = SHOP_PRODUCTS.find((p) => p.id === productId);
      setCompany((prev) => {
        const res = buyShopProduct(prev, productId);
        if (!res.ok) {
          showToast('Alışveriş yapılamadı', res.reason);
          return prev;
        }
        soundEngine.playPickup();
        showToast(
          `${item?.name ?? 'Ürün'} Alındı!`,
          'Elinde görünüyor · Kalanı [G] ile tüketebilirsin.'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleBuyToBackpack = useCallback((productId: HeldItemId) => {
    setCompany((prev) => {
      const result = buyToBackpack(prev, productId);
      if (!result.ok) { showToast('Çantaya alınamadı', result.reason); return prev; }
      soundEngine.playPickup();
      showToast('Ürün çantaya eklendi');
      return result.nextState;
    });
  }, [showToast]);

  const inventoryAccess = {
    nearVehicle: !telemetry.isOnFoot || telemetry.nearVehicle,
    stopped: telemetry.speedKmh < 2,
    nearGarage: Math.hypot(telemetry.x + 3.2, telemetry.z - 38) < 30,
  };
  const handleMoveInventory = useCallback((from: InventoryContainer, to: InventoryContainer, item: InventoryItemId) => {
    setCompany((prev) => {
      const result = moveInventoryItem(prev, from, to, item, 1, inventoryAccess);
      if (!result.ok) { showToast('Aktarım yapılamadı', result.reason); return prev; }
      soundEngine.playClick();
      return result.nextState;
    });
  }, [inventoryAccess.nearVehicle, inventoryAccess.nearGarage, inventoryAccess.stopped, showToast]);
  const handleConsumeInventory = useCallback((id: HeldItemId) => {
    setCompany((prev) => {
      const result = consumeBackpackProduct(prev, id);
      if (!result.ok) { showToast('Ürün tüketilemedi', result.reason); return prev; }
      soundEngine.playPickup();
      return result.nextState;
    });
  }, [showToast]);

  const handleConsumeHeldItem = useCallback(() => {
    setCompany((prev) => {
      const res = consumeHeldItem(prev);
      if (!res.consumed) return prev;
      soundEngine.playPickup();
      showToast(
        `${res.productName ?? 'Ürün'} Tüketildi`,
        res.finished ? 'Tümü bitti, enerjin yenilendi!' : 'Bir kullanım daha elinde hazır.'
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleWorkShopShift = useCallback(
    (shopId: ShopId) => {
      setCompany((prev) => {
        const res = workShopShift(prev, shopId);
        soundEngine.playDeliveryComplete();
        showToast(
          `Vardiya Tamamlandı! +${formatMoneyTL(res.pay)}`,
          `${res.shopName} · +25 XP kazanıldı`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleNavigateToRealEstate = useCallback(() => {
    soundEngine.playClick();
    setBranchWaypoint({
      name: REAL_ESTATE_OFFICE.name,
      x: REAL_ESTATE_OFFICE.x,
      z: REAL_ESTATE_OFFICE.z,
    });
    setTabletOpen(false);
    setFullMapOpen(false);
    showToast(
      'Emlakçı Rotası Oluşturuldu',
      `${REAL_ESTATE_OFFICE.name} · Pazarlık & ev kiralama için [E]`
    );
  }, [showToast]);

  const handleNavigateToApartment = useCallback(
    (apt: ApartmentListing) => {
      soundEngine.playClick();
      setBranchWaypoint({
        name: apt.buildingName,
        x: apt.x,
        z: apt.z,
      });
      setTabletOpen(false);
      setFullMapOpen(false);
      setRealEstateOpen(false);
      showToast(
        'Apartman Rotası Oluşturuldu',
        `${apt.buildingName} · Cam lobi kapısından yürüyerek içeri gir`
      );
    },
    [showToast]
  );

  const handleOpenRealEstate = useCallback(() => {
    soundEngine.playClick();
    setTabletOpen(false);
    setFullMapOpen(false);
    setRealEstateOpen(true);
  }, []);

  const handleNegotiateRent = useCallback(
    (apartmentId: string) => {
      const res = negotiateApartmentRent(company, apartmentId);
      if (res.ok) {
        soundEngine.playPickup();
        setCompany(res.nextState);
        showToast(
          `Pazarlık Başarılı! %${res.discountPct} İndirim`,
          `Yeni aylık kira: ${formatMoneyTL(res.newRentTL)}`
        );
      } else {
        soundEngine.playClick();
      }
      return { ok: res.ok, brokerReply: res.brokerReply };
    },
    [company, showToast]
  );

  const handleRentApartment = useCallback(
    (apartmentId: string) => {
      setCompany((prev) => {
        const res = rentApartment(prev, apartmentId);
        if (!res.ok) {
          showToast('Ev Kiralanamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `Ev Kiralandı! (-${formatMoneyTL(res.paidTL)})`,
          `${res.buildingName} artık senin evin! Kapıdan girip uyuyabilirsin.`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleSleepInApartment = useCallback(() => {
    setCompany((prev) => {
      const res = sleepInApartment(prev);
      if (!res.ok) {
        showToast('Uyuyamadın', res.reason);
        return prev;
      }
      soundEngine.playDeliveryComplete();
      showToast(
        `Dinlendin! Enerji %100 · Saat ${res.nextClockLabel}`,
        res.fleetBonusTL > 0
          ? `Uyurken filondan +${formatMoneyTL(res.fleetBonusTL)} gelir birikti`
          : 'Yeni güne enerjik başlamaya hazırsın!'
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleSetPaint = useCallback(
    (hex: string) => {
      soundEngine.playClick();
      setCompany((prev) => setVehicleCustomPaint(prev, prev.activeVehicleId, hex));
      showToast('Araç Boyası Güncellendi!', 'Yeni kaporta rengi 3D sahneye uygulandı.');
    },
    [showToast]
  );

  const handleSetRim = useCallback(
    (hex: string) => {
      soundEngine.playClick();
      setCompany((prev) => setVehicleCustomRim(prev, prev.activeVehicleId, hex));
      showToast('Jant Kaplaması Güncellendi!');
    },
    [showToast]
  );

  const handleNavigateToShowroom = useCallback(
    (gallery?: AutoShowroomLocation) => {
      const target = gallery ?? AUTO_SHOWROOM;
      soundEngine.playClick();
      setBranchWaypoint({
        name: target.name,
        x: target.x,
        z: target.z,
      });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast(
        'Oto Galeri Rotası Oluşturuldu',
        `${target.name} · Canlı podyum & pazarlık için [E]`
      );
    },
    [showToast]
  );

  const handleNavigateToSanayi = useCallback(
    (complex?: SanayiWorkshopLocation) => {
      const target = complex ?? SANAYI_WORKSHOP;
      soundEngine.playClick();
      setBranchWaypoint({
        name: target.name,
        x: target.x,
        z: target.z,
      });
      setTabletOpen(false);
      setFullMapOpen(false);
      showToast(
        'Sanayi Sitesi Rotası Oluşturuldu',
        `${target.name} · 6 Uzman Dükkan, Ekspertiz, Boya & Yıkama`
      );
    },
    [showToast]
  );

  const handleNavigateToDoguGaraji = useCallback(() => {
    soundEngine.playClick();
    setBranchWaypoint({
      name: DOGU_GARAJI_COMPLEX.name,
      x: DOGU_GARAJI_COMPLEX.x,
      z: DOGU_GARAJI_COMPLEX.z,
    });
    setTabletOpen(false);
    setFullMapOpen(false);
    showToast(
      'Doğu Garajı Rotası Oluşturuldu',
      'Kültür & Ticaret Merkezi, Nekropol Müzesi ve Halk Otobüsü Peronları'
    );
  }, [showToast]);

  const handleOpenShowroom = useCallback(
    (initialVehicleId?: VehicleId, galleryId?: string | null) => {
      soundEngine.playClick();
      setTabletOpen(false);
      setFullMapOpen(false);
      setRealEstateOpen(false);
      setSanayiModal({ open: false });
      setShowroomModal({ open: true, initialVehicleId, galleryId });
    },
    []
  );

  const handleOpenSanayi = useCallback(
    (
      initialZone?: 'ekspertiz' | 'boya_modifiye' | 'yikama',
      complexId?: string | null
    ) => {
      soundEngine.playClick();
      setTabletOpen(false);
      setFullMapOpen(false);
      setRealEstateOpen(false);
      setShowroomModal({ open: false });
      setSanayiModal({ open: true, initialZone: initialZone || 'ekspertiz', complexId });
    },
    []
  );

  const handleNegotiateShowroomVehicle = useCallback(
    (vehicleId: VehicleId, galleryId?: string | null) => {
      setCompany((prev) => {
        const res = negotiateGalleryVehicle(prev, vehicleId, galleryId);
        if (!res.ok) {
          soundEngine.playClick();
          showToast('Pazarlık Sınırında', res.dealerReply);
          return prev;
        }
        soundEngine.playPickup();
        showToast(
          `Pazarlık Başarılı! -%${res.discountPct} İndirim`,
          `Yeni galeri fiyatı: ${formatMoneyTL(res.finalPriceTL)}`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handlePerformSanayiShopService = useCallback(
    (shopId: SanayiShopId) => {
      setCompany((prev) => {
        const res = performSanayiShopService(prev, shopId);
        if (!res.ok) {
          soundEngine.playClick();
          showToast('Sanayi İşlemi Yapılamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        viewportCtrlRef.current?.setFuel(res.nextState.currentFuelL);
        showToast(
          `${res.shopTitle} (-${formatMoneyTL(res.costTL)})`,
          res.perkSummary
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleVehicleCollisionWear = useCallback((damagePct: number, dirtPct: number) => {
    setCompany((prev) => applyVehicleWear(prev, damagePct, dirtPct));
  }, []);

  const handleRepairAtSanayi = useCallback(() => {
    setCompany((prev) => {
      const res = repairVehicleAtSanayi(prev);
      if (!res.ok) {
        showToast('Ekspertiz Tamiri Yapılamadı', res.reason);
        return prev;
      }
      soundEngine.playDeliveryComplete();
      showToast(
        `Oto Ekspertiz & Tam Bakım Tamamlandı (-${formatMoneyTL(res.costTL)})`,
        'Motor, şanzıman ve kaporta kondisyonu %100 yenilendi!'
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleWashAtSanayi = useCallback(() => {
    setCompany((prev) => {
      const res = washVehicleAtSanayi(prev);
      if (!res.ok) {
        showToast('Oto Yıkama Yapılamadı', res.reason);
        return prev;
      }
      soundEngine.playPickup();
      showToast(
        `Köpüklü Yıkama & Seramik Cila Tamamlandı (-${formatMoneyTL(res.costTL)})`,
        'Aracın podyum parlaklığına kavuştu (%100 Temizlik).'
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleSetTint = useCallback(
    (tintId: WindowTintId) => {
      setCompany((prev) => {
        const res = setVehicleCustomTint(prev, prev.activeVehicleId, tintId);
        if (!res.ok) {
          showToast('Cam Filmi Uygulanamadı', res.reason);
          return prev;
        }
        soundEngine.playPickup();
        showToast(
          'Cam Filmi Uygulandı!',
          res.costTL > 0 ? `-${formatMoneyTL(res.costTL)} · 3D camlara uygulandı.` : 'Standart şeffaf cam aktif.'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleApplyCustomPlate = useCallback(
    (plateText: string) => {
      setCompany((prev) => {
        const res = setVehicleCustomPlate(prev, prev.activeVehicleId, plateText);
        if (!res.ok) {
          showToast('Özel Plaka Basılamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `Özel Plaka Basıldı: ${res.normalizedPlate}`,
          `-${formatMoneyTL(res.costTL)} · Ön ve arka 3D plakalar güncellendi!`
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleTakeHighwayRest = useCallback(
    (restStopName: string) => {
      setCompany((prev) => {
        const res = takeHighwayRestBreak(prev);
        if (!res.ok) {
          showToast('Dinlenme Tesisi Molası Alınamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast(
          `${restStopName} · Çay-Tost & Yıkama (-${formatMoneyTL(res.costTL)})`,
          'Açlık, susuzluk ve enerjin yenilendi; aracın yıkandı!'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleEdsFine = useCallback(
    (amount: number, radarName: string) => {
      setCompany((prev) => applyTrafficFine(prev, amount));
      showToast(`EDS Hız Cezası! -${formatMoneyTL(amount)}`, `${radarName} hız sınırını aştın`);
    },
    [showToast]
  );

  const handleUpgrade = useCallback(
    (key: UpgradeKey) => {
      setCompany((prev) => {
        const res = purchaseUpgrade(prev, key);
        if (!res.ok) {
          showToast('Geliştirme yapılamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        viewportCtrlRef.current?.setFuel(res.nextState.currentFuelL);
        showToast('Araç Geliştirildi!', 'Yeni performans değerleri aktif.');
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleSelectOrBuyVehicle = useCallback(
    (vehicleId: VehicleId, galleryId?: string | null) => {
      setCompany((prev) => {
        const res = galleryId
          ? buyOrSelectVehicleAtGallery(prev, vehicleId, galleryId)
          : buyOrSelectVehicle(prev, vehicleId);
        if (!res.ok) {
          showToast('Araç alınamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        viewportCtrlRef.current?.setFuel(res.nextState.currentFuelL);
        showToast(
          'Araç Değiştirildi!',
          'freeTuneApplied' in res && res.freeTuneApplied
            ? 'VIP Galeri hediyesi Sv.1 Motor & Süspansiyon ile hazır!'
            : 'Yeni aracın Antalya yollarında hazır.'
        );
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleQuickRefuel = useCallback(() => {
    setCompany((prev) => {
      const res = refuelVehicle(prev);
      if (!res.ok) {
        showToast('Depo zaten dolu veya bakiye yetersiz');
        return prev;
      }
      soundEngine.playPickup();
      viewportCtrlRef.current?.setFuel(res.nextState.currentFuelL);
      showToast(
        'Depo Dolduruldu!',
        `+${Math.round(res.added)} l yakıt · -${formatMoneyTL(res.cost)}`
      );
      return res.nextState;
    });
  }, [showToast]);

  const handleEmergencyFuel = useCallback(() => {
    setCompany((prev) => {
      const st = getVehicleStats(prev);
      const nextFuel = Math.min(st.fuelCapacityL, prev.currentFuelL + 15);
      viewportCtrlRef.current?.setFuel(nextFuel);
      soundEngine.playPickup();
      showToast('Acil Yakıt Eklendi', '+15 l yakıt depona aktarıldı.');
      return { ...prev, currentFuelL: nextFuel };
    });
  }, [showToast]);

  const handleTowToGarage = useCallback(() => {
    soundEngine.playClick();
    viewportCtrlRef.current?.teleportToGarage();
    setTabletOpen(false);
    showToast('Muratpaşa Garaja Dönüldü', 'Cumhuriyet Cd. başlangıç noktasındasın.');
  }, [showToast]);

  const handleUnlockDistrict = useCallback(
    (districtId: DistrictId) => {
      setCompany((prev) => {
        const res = unlockDistrict(prev, districtId);
        if (!res.ok) {
          showToast('Bölge açılamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        setJobSeed((s) => s + 1);
        showToast('Yeni Antalya İlçesi Açıldı!', 'Yüksek kazançlı siparişler listeye eklendi.');
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleHireDriver = useCallback(
    (driverId: string) => {
      setCompany((prev) => {
        const res = hireDriver(prev, driverId);
        if (!res.ok) {
          showToast('Şoför işe alınamadı', res.reason);
          return prev;
        }
        soundEngine.playDeliveryComplete();
        showToast('Yeni Kurye İşe Alındı!', 'Şirketin artık her dakika otomatik gelir üretiyor.');
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      setCompany((prev) => {
        const res = claimMissionReward(prev, missionId);
        if (!res.ok) return prev;
        soundEngine.playDeliveryComplete();
        showToast('Görev Ödülü Alındı!');
        return res.nextState;
      });
    },
    [showToast]
  );

  const handleResetSave = useCallback(() => {
    const fresh = createInitialCompanyState();
    setCompany(fresh);
    viewportCtrlRef.current?.setFuel(fresh.currentFuelL);
    viewportCtrlRef.current?.teleportToGarage();
    setJobSeed((s) => s + 1);
    setActiveDelivery(null);
    setBranchWaypoint(null);
    setShopModal(null);
    setRealEstateOpen(false);
    setShowroomModal({ open: false });
    setSanayiModal({ open: false });
    setTabletTab('career');
    setScreenState('playing');
    showToast('Yeni Kariyer Başlatıldı', 'Telefonundan veya şubelerden ilk işine başvur!');
  }, [showToast]);

  const unreadMessages = company.messages.filter((m) => !m.read).length;
  const activeTintOption = WINDOW_TINT_PALETTE.find(
    (t) => t.id === (company.customTintByVehicle[company.activeVehicleId] || 'clear')
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1116]" data-player-x={telemetry.x} data-player-z={telemetry.z} data-player-heading={telemetry.heading} data-player-on-foot={telemetry.isOnFoot}>
      {/* Isolated 3D Antalya WebGL Canvas (mounts once, never tears down on HUD updates) */}
      <AntalyaViewport
        screenState={screenState}
        tabletOpen={tabletOpen || fullMapOpen}
        settingsOpen={settingsOpen}
        shopModalOpen={Boolean(shopModal)}
        realEstateModalOpen={realEstateOpen}
        showroomModalOpen={showroomModal.open}
        sanayiModalOpen={sanayiModal.open}
        mallModalOpen={Boolean(mallModalId)}
        phase3ModalOpen={phase3Modal.open}
        vehicleId={company.activeVehicleId}
        customPaintHex={company.customPaintByVehicle[company.activeVehicleId]}
        customRimHex={company.customRimByVehicle[company.activeVehicleId]}
        customTintHex={activeTintOption?.hex}
        customPlateText={company.customPlateByVehicle[company.activeVehicleId]}
        heldItem={company.heldItem}
        rentedApartmentId={company.rentedApartmentId}
        hiredDriversCount={hiredDriversCount}
        vehicleStats={vehicleStats}
        initialFuelL={company.currentFuelL}
        gameClockMinutes={company.gameClockMinutes}
        settings={settings}
        activeDelivery={activeDelivery}
        branchWaypoint={branchWaypoint ? { x: branchWaypoint.x, z: branchWaypoint.z } : null}
        cameraMode={cameraMode}
        touchInputsRef={touchInputsRef}
        controllerRef={viewportCtrlRef}
        onTelemetry={setTelemetry}
        onFuelChange={handleFuelChange}
        onReachTarget={handleReachTarget}
        onCargoDamage={handleCargoDamage}
        onVehicleCollisionWear={handleVehicleCollisionWear}
        onToggleTablet={handleToggleTablet}
        onTogglePause={handleTogglePause}
        onCycleCamera={handleCycleCamera}
        onQuickRefuel={handleQuickRefuel}
        onEdsFine={handleEdsFine}
        onInteractCareerBranch={(cid) => handleApplyCareer(cid, true)}
        onOpenShopModal={handleOpenShopModal}
        onOpenRealEstate={handleOpenRealEstate}
        onOpenShowroom={handleOpenShowroom}
        onOpenSanayi={handleOpenSanayi}
        onOpenMallModal={handleOpenMallModal}
        onOpenPhase3Modal={handleOpenPhase3Modal}
        onTakeHighwayRest={handleTakeHighwayRest}
        onSleepAtHome={handleSleepInApartment}
        onConsumeHeldItem={handleConsumeHeldItem}
        onToggleFullMap={handleToggleFullMap}
        onNotify={showToast}
      />

      {/* Title Screen over live Antalya 3D Flyover */}
      {screenState === 'title' && (
        <TitleScreen
          companyName={company.name}
          money={company.money}
          deliveries={company.totalDeliveries}
          onStart={handleStartGame}
        />
      )}

      {/* Driving / On-Foot / Inside-Shop / Inside-Apartment HUD */}
      {screenState === 'playing' &&
        !tabletOpen &&
        !settingsOpen &&
        !fullMapOpen &&
        !shopModal &&
        !realEstateOpen &&
        !showroomModal.open &&
        !sanayiModal.open &&
        !mallModalId &&
        !phase3Modal.open && (
        <DrivingHUD
          money={company.money}
          level={company.level}
          hunger={company.hunger}
          thirst={company.thirst}
          energy={company.energy}
          heldItem={company.heldItem}
          heldItemUses={company.heldItemUses}
          rentedApartmentId={company.rentedApartmentId}
          activeCareer={company.activeCareer}
          branchWaypoint={branchWaypoint}
          gameClockMinutes={company.gameClockMinutes}
          timePreset={settings.timePreset}
          controlScheme={settings.controlScheme}
          transmissionMode={settings.transmissionMode}
          minimapFullView={settings.minimapFullView}
          unreadMessages={unreadMessages}
          isMotorcycle={isMotorcycle(company.activeVehicleId)}
          activeDelivery={activeDelivery}
          telemetry={telemetry}
          cameraMode={cameraMode}
          muted={settings.muted}
          touchInputsRef={touchInputsRef}
          onOpenTablet={() => {
            soundEngine.playClick();
            setTabletTab('home');
            setTabletOpen(true);
          }}
          onOpenCareerTab={() => {
            soundEngine.playClick();
            setTabletTab('career');
            setTabletOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onOpenFullMap={handleToggleFullMap}
          onOpenPhase3Modal={() => handleOpenPhase3Modal(null)}
          onToggleMinimapView={() => {
            soundEngine.playClick();
            setSettings((prev) => ({ ...prev, minimapFullView: !prev.minimapFullView }));
          }}
          onToggleOnFoot={() => viewportCtrlRef.current?.toggleOnFoot()}
          onCycleCamera={handleCycleCamera}
          onToggleHeadlights={() => viewportCtrlRef.current?.toggleHeadlights()}
          onToggleWipers={() => viewportCtrlRef.current?.toggleWipers()}
          onShiftGear={(delta) => viewportCtrlRef.current?.shiftGear(delta)}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onActionInteract={() => viewportCtrlRef.current?.triggerInteract()}
          onConsumeHeldItem={handleConsumeHeldItem}
          onExitShop={() => viewportCtrlRef.current?.exitShop()}
          onExitApartment={() => viewportCtrlRef.current?.exitApartment()}
        />
      )}

      {screenState === 'playing' && company.underground.active && !tabletOpen && !fullMapOpen && (
        <div data-testid="underground-hud" className="pointer-events-none absolute top-28 left-4 z-20 rounded-xl bg-slate-950/90 border border-amber-400/40 px-3 py-2 text-xs text-amber-100 shadow-lg">
          Riskli iş · {UNDERGROUND_STOPS.find(stop => stop.id === company.underground.active?.destinationId)?.name} · {Math.floor(company.underground.active.remainingSeconds / 60)}:{String(company.underground.active.remainingSeconds % 60).padStart(2, '0')}
        </div>
      )}

      {/* Full-Screen Interactive Antalya City Map Modal */}
      {screenState === 'playing' && fullMapOpen && (
        <FullAntalyaMapModal
          playerX={telemetry.x}
          playerZ={telemetry.z}
          heading={telemetry.heading}
          routePoints={telemetry.routePoints}
          targetPoint={
            activeDelivery
              ? activeDelivery.phase === 'pickup'
                ? { x: activeDelivery.job.pickup.x, z: activeDelivery.job.pickup.z }
                : {
                    x: activeDelivery.job.stops[activeDelivery.currentStopIndex].x,
                    z: activeDelivery.job.stops[activeDelivery.currentStopIndex].z,
                  }
              : branchWaypoint
              ? { x: branchWaypoint.x, z: branchWaypoint.z }
              : null
          }
          rentedApartmentId={company.rentedApartmentId}
          onSelectBranchWaypoint={handleNavigateToBranch}
          onSelectShopWaypoint={handleNavigateToShop}
          onSelectFuelWaypoint={handleNavigateToFuel}
          onSelectMallWaypoint={handleNavigateToMall}
          onSelectRealEstateWaypoint={handleNavigateToRealEstate}
          onSelectShowroomWaypoint={handleNavigateToShowroom}
          onSelectSanayiWaypoint={handleNavigateToSanayi}
          onSelectDoguGarajiWaypoint={handleNavigateToDoguGaraji}
          onSelectApartmentWaypoint={handleNavigateToApartment}
          onSelectLandmarkWaypoint={handleNavigateToLandmark}
          onSelectHospital={() => { setBranchWaypoint({name:HOSPITAL.name,x:HOSPITAL.entranceX,z:HOSPITAL.entranceZ}); setFullMapOpen(false); showToast('Hastane rotası oluşturuldu', HOSPITAL.name); }}
          onSelectPoliceStation={() => { setBranchWaypoint({name:POLICE_STATION.name,x:POLICE_STATION.entranceX,z:POLICE_STATION.entranceZ}); setFullMapOpen(false); showToast('Karakol rotası oluşturuldu', POLICE_STATION.name); }}
          onSelectOuterHubWaypoint={handleNavigateToOuterHub}
          onSelectOuterDistrict={handleNavigateToDistrict}
          onClose={() => {
            soundEngine.playClick();
            setFullMapOpen(false);
          }}
        />
      )}

      {/* Phase 3: Antalya Outer Districts & Intercity Highway Logistics Terminal Modal */}
      {screenState === 'playing' && phase3Modal.open && (
        <Phase3RegionalModal
          open={phase3Modal.open}
          initialHubId={phase3Modal.hubId}
          company={company}
          onStartContract={handleStartRegionalContract}
          onCompleteContract={handleCompleteRegionalContract}
          onBuySpecialty={handleBuyHighwaySpecialty}
          onUnlockIntercityRoute={handleUnlockIntercityRoute}
          onRefuelAtTerminal={handleRefuelAtHighwayTerminal}
          onRouteToHub={handleNavigateToOuterHub}
          onClose={() => {
            soundEngine.playClick();
            setPhase3Modal({ open: false, hubId: null });
          }}
        />
      )}

      {/* Walk-In AVM Interior Modal (Yemek Katı, TeknoAkdeniz Kurye Ekipmanları, Akdeniz Ev & Dekorasyon, Barista Vardiyası) */}
      {screenState === 'playing' && mallModalId && (
        <MallInteriorModal
          mallId={mallModalId}
          company={company}
          onBuyFood={handleBuyMallFood}
          onBuyGear={handleBuyCourierGear}
          onBuyHomeUpgrade={handleBuyHomeUpgrade}
          onWorkMallShift={handleWorkMallShift}
          onClose={() => {
            soundEngine.playClick();
            setMallModalId(null);
          }}
        />
      )}

      {/* 07 Akdeniz Oto Galeri & Showroom Modal */}
      {screenState === 'playing' && showroomModal.open && (
        <AutoShowroomModal
          open={showroomModal.open}
          initialVehicleId={showroomModal.initialVehicleId}
          initialGalleryId={showroomModal.galleryId}
          company={company}
          onNegotiate={handleNegotiateShowroomVehicle}
          onBuyOrSelect={handleSelectOrBuyVehicle}
          onClose={() => {
            soundEngine.playClick();
            setShowroomModal({ open: false });
          }}
        />
      )}

      {/* Akdeniz Sanayi Sitesi · Ekspertiz, Boya, Cam Filmi, Özel Plaka & 6 Uzman Dükkan Modal */}
      {screenState === 'playing' && sanayiModal.open && (
        <SanayiWorkshopModal
          open={sanayiModal.open}
          initialZone={sanayiModal.initialZone}
          initialComplexId={sanayiModal.complexId}
          company={company}
          onRepairVehicle={handleRepairAtSanayi}
          onWashVehicle={handleWashAtSanayi}
          onPerformShopService={handlePerformSanayiShopService}
          onSelectPaint={handleSetPaint}
          onSelectRim={handleSetRim}
          onSelectTint={handleSetTint}
          onApplyCustomPlate={handleApplyCustomPlate}
          onClose={() => {
            soundEngine.playClick();
            setSanayiModal({ open: false });
          }}
        />
      )}

      {/* Enterable Market Shopping & Cashier Shift Modal */}
      {screenState === 'playing' && shopModal && (
        <ShopCatalogModal
          shopId={shopModal.shopId}
          initialFocus={shopModal.zone}
          money={company.money}
          hunger={company.hunger}
          thirst={company.thirst}
          heldItem={company.heldItem}
          heldItemUses={company.heldItemUses}
          onBuyProduct={handleBuyShopProduct}
          onBuyToBackpack={handleBuyToBackpack}
          onWorkShift={handleWorkShopShift}
          onClose={() => {
            soundEngine.playClick();
            setShopModal(null);
          }}
        />
      )}

      {/* 07 Akdeniz Emlak Real Estate Negotiation & Apartment Rental Modal */}
      {screenState === 'playing' && realEstateOpen && (
        <RealEstateModal
          company={company}
          onNegotiate={handleNegotiateRent}
          onRent={handleRentApartment}
          onNavigateToApartment={handleNavigateToApartment}
          onClose={() => {
            soundEngine.playClick();
            setRealEstateOpen(false);
          }}
        />
      )}

      {/* Settings & Control Modes Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => {
            soundEngine.playClick();
            setSettingsOpen(false);
          }}
        />
      )}

      {/* In-Game Courier Tablet (Kariyer / İşler / Mesaj / Aracım / Şirket / Emlak / Görev) */}
      {screenState === 'playing' && tabletOpen && (
        <CourierTablet
          company={company}
          playerPos={{ x: telemetry.x, z: telemetry.z }}
          activeTab={tabletTab}
          jobOffers={jobOffers}
          activeDelivery={activeDelivery}
          onTabChange={setTabletTab}
          onOpenFullMap={handleToggleFullMap}
          onClose={() => {
            soundEngine.playClick();
            setTabletOpen(false);
          }}
          onApplyCareer={(cid) => handleApplyCareer(cid, false)}
          onNavigateToBranch={handleNavigateToBranch}
          onAcceptJob={handleAcceptJob}
          onCancelJob={() => {
            setActiveDelivery(null);
            showToast('Sipariş İptal Edildi');
          }}
          onRefreshJobs={() => {
            soundEngine.playClick();
            setJobSeed((s) => s + 1);
          }}
          onUpgrade={handleUpgrade}
          onSetPaint={handleSetPaint}
          onSetRim={handleSetRim}
          onSelectOrBuyVehicle={handleSelectOrBuyVehicle}
          onRefuelFull={handleQuickRefuel}
          onEmergencyFuel={handleEmergencyFuel}
          onTowToGarage={handleTowToGarage}
          onUnlockDistrict={handleUnlockDistrict}
          onHireDriver={handleHireDriver}
          onRenameCompany={(name) => {
            setCompany((prev) => ({ ...prev, name }));
            showToast('Şirket Adı Güncellendi', name);
          }}
          onClaimMission={handleClaimMission}
          onMarkMessagesRead={() =>
            setCompany((prev) => ({
              ...prev,
              messages: prev.messages.map((m) => ({ ...m, read: true })),
            }))
          }
          onOpenRealEstate={handleOpenRealEstate}
          onNavigateToRealEstate={handleNavigateToRealEstate}
          onNavigateToApartment={handleNavigateToApartment}
          onRentApartment={handleRentApartment}
          nearPoliceStation={telemetry.isOnFoot && Math.hypot(telemetry.x - POLICE_STATION.entranceX, telemetry.z - POLICE_STATION.entranceZ) < 14}
          nearDealer={telemetry.isOnFoot && Math.hypot(telemetry.x - UNDERGROUND_DEALER.entranceX, telemetry.z - UNDERGROUND_DEALER.entranceZ) < 12}
          onNavigateSecurity={destination => {
            const place = destination === 'station' ? POLICE_STATION : UNDERGROUND_DEALER;
            setBranchWaypoint({name: place.name, x: place.entranceX, z: place.entranceZ});
            setTabletOpen(false); showToast('Rota oluşturuldu', place.name);
          }}
          onSecurityAction={action => {
            const station = telemetry.isOnFoot && Math.hypot(telemetry.x - POLICE_STATION.entranceX, telemetry.z - POLICE_STATION.entranceZ) < 14;
            const dealer = telemetry.isOnFoot && Math.hypot(telemetry.x - UNDERGROUND_DEALER.entranceX, telemetry.z - UNDERGROUND_DEALER.entranceZ) < 12;
            const result = action === 'payFine' ? payOutstandingFines(company, station) : action === 'permit' ? issuePermit(company, station) : action === 'legalWeapon' ? acquireWeapon(company, 'station', station) : action === 'illegalWeapon' ? acquireWeapon(company, 'dealer', dealer) : action === 'buyGoods' ? buyContraband(company, dealer) : action === 'sellGoods' ? sellContraband(company, dealer) : consumeContraband(company);
            if (result.ok) setCompany(result.state);
            showToast('Asayiş', result.reason);
          }}
          onUndergroundAction={action => {
            const nearDealer = telemetry.isOnFoot && Math.hypot(telemetry.x - UNDERGROUND_DEALER.entranceX, telemetry.z - UNDERGROUND_DEALER.entranceZ) < 12;
            if (action === 'route') {
              const target = UNDERGROUND_STOPS.find(stop => stop.id === company.underground.active?.destinationId);
              if (target) { setBranchWaypoint({name:target.name,x:target.x,z:target.z}); setTabletOpen(false); showToast('İş rotası oluşturuldu', target.name); }
              return;
            }
            if (action === 'cancel') {
              if (!company.underground.active) { showToast('Yeraltı işi', 'Aktif iş yok.'); return; }
              setCompany(prev => failUndergroundJob(prev)); setBranchWaypoint(null); showToast('İş iptal edildi', 'Teminat ve itibar kaybedildi.'); return;
            }
            if (action === 'start' && activeDelivery) { showToast('Yeraltı işi', 'Önce aktif teslimatını tamamla veya iptal et.'); return; }
            const result = action === 'start' ? acceptUndergroundJob(company, nearDealer) : finishUndergroundJob(company, {x:telemetry.x,z:telemetry.z}, telemetry.isOnFoot);
            if (result.ok) {
              setCompany(result.state);
              if (action === 'start' && result.state.underground.active) {
                const target=UNDERGROUND_STOPS.find(stop => stop.id === result.state.underground.active?.destinationId);
                if (target) { setBranchWaypoint({name:target.name,x:target.x,z:target.z}); setTabletOpen(false); }
              } else if (action === 'finish') setBranchWaypoint(null);
            }
            showToast('Yeraltı işi', result.message);
          }}
          onEmergencyCare={() => {
            const nearHospital = Math.hypot(telemetry.x - HOSPITAL.entranceX, telemetry.z - HOSPITAL.entranceZ) < 14 && telemetry.speedKmh < 2;
            const result = requestEmergencyCare(company, nearHospital);
            if (result.error) showToast('Sağlık desteği', result.error);
            else { setCompany(result.state); showToast('Sağlık desteği', 'Tedavi tamamlandı.'); }
          }}
          onNavigateHospital={() => {
            setBranchWaypoint({ name: HOSPITAL.name, x: HOSPITAL.entranceX, z: HOSPITAL.entranceZ });
            setTabletOpen(false); showToast('Hastane rotası oluşturuldu', HOSPITAL.name);
          }}
          onPublishPhoto={(image, caption) => {
            const result = addPost(company.social, image, caption);
            if (!result.error) setCompany(prev => ({ ...prev, social: result.social }));
            return result.error;
          }}
          onToggleLive={() => setCompany(prev => ({ ...prev, social: toggleLive(prev.social) }))}
          onLikePhoto={id => setCompany(prev => ({ ...prev, social: toggleLike(prev.social, id) }))}
          onCommentPhoto={(id, text) => setCompany(prev => ({ ...prev, social: commentOnPost(prev.social, id, text) }))}
          onDeletePhoto={id => setCompany(prev => ({ ...prev, social: deletePost(prev.social, id) }))}
          onAddContact={(name, number) => {
            const result = addContact(company.phone, name, number);
            if (!result.error) setCompany(prev => ({ ...prev, phone: result.phone }));
            return result.error;
          }}
          onRemoveContact={(id) => setCompany(prev => ({ ...prev, phone: removeContact(prev.phone, id) }))}
          inventoryAccess={inventoryAccess}
          onMoveInventory={handleMoveInventory}
          onConsumeInventory={handleConsumeInventory}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Oyun Duraklatıldı"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#14171F] border border-white/12 p-6 shadow-2xl">
            <h2 className="text-xl font-extrabold text-white">Oyun Duraklatıldı</h2>
            <p className="mt-1 text-xs text-slate-400">{company.name} · Antalya</p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#1B1F29]">
                <div className="text-[11px] text-slate-400">Bakiye</div>
                <div className="text-base font-extrabold text-emerald-400 font-mono-nums">
                  {formatMoneyTL(company.money)}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#1B1F29]">
                <div className="text-[11px] text-slate-400">Teslimat</div>
                <div className="text-base font-extrabold text-white font-mono-nums">
                  {company.totalDeliveries}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                Sürüşe Devam Et
              </button>
              <button
                type="button"
                onClick={() => {
                  setScreenState('playing');
                  setSettingsOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-[#222734] hover:bg-[#2C3344] text-[#FACC15] font-bold text-xs cursor-pointer"
              >
                Ayarlar ve Kontroller
              </button>
              <button
                type="button"
                onClick={() => {
                  viewportCtrlRef.current?.teleportToGarage();
                  setScreenState('playing');
                }}
                className="w-full py-2.5 rounded-xl bg-[#222734] hover:bg-[#2C3344] text-white font-bold text-xs cursor-pointer"
              >
                Muratpaşa Garaja Dön
              </button>
              <button
                type="button"
                onClick={() => setScreenState('title')}
                className="w-full py-2.5 rounded-xl bg-[#1B1F29] hover:bg-[#252B39] text-slate-300 font-bold text-xs cursor-pointer"
              >
                Ana Menüye Dön
              </button>
              <button
                type="button"
                onClick={handleResetSave}
                className="w-full py-2 rounded-xl text-red-400 hover:bg-red-500/10 font-semibold text-xs cursor-pointer"
              >
                Kariyeri Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Floating Notification Toast */}
      {toast && (
        <div
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-5 py-2 rounded-2xl bg-[#11141B]/95 border border-[#FACC15]/50 shadow-2xl text-center pointer-events-none max-w-[90vw]"
          role="status"
        >
          <div className="text-sm font-extrabold text-[#FACC15]">{toast.title}</div>
          {toast.subtitle && (
            <div className="text-xs text-slate-200 mt-0.5">{toast.subtitle}</div>
          )}
        </div>
      )}
    </main>
  );
}
