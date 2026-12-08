import type { UndergroundState } from './jobs/underground';
import type { SecurityState } from './interactions/security';
import type { InjuryState } from './interactions/accidents';
import type { SocialState } from './phone/social';
import type { PhoneState } from './phone/contacts';
import type { InventoryState } from './inventory/inventory';
export type GameScreenState = 'title' | 'playing' | 'paused';

export type DistrictId = 'muratpasa' | 'kaleici' | 'konyaalti' | 'lara' | 'kepez';

export type VehicleId = 'sahin' | 'moto_scooter' | 'doblo' | 'moto_maxi' | 'panelvan' | 'kamyonet' | 'hatchback' | 'suv';

export type TrafficVehicleType = 'sedan' | 'taxi' | 'hatchback' | 'suv' | 'minibus' | 'bus' | 'van';

export type UpgradeKey = 'engine' | 'suspension' | 'cargo' | 'fuelTank';

export type CareerId = 'unemployed' | 'kurye' | 'taksi' | 'yemek' | 'lojistik';

export type TabletTab =
  | 'home'
  | 'career'
  | 'jobs'
  | 'messages'
  | 'vehicle'
  | 'company'
  | 'housing'
  | 'missions'
  | 'bank'
  | 'inventory'
  | 'contacts'
  | 'camera'
  | 'social'
  | 'health'
  | 'security';

export type VehicleSubTab = 'upgrade' | 'customize' | 'roadside' | 'garage';

export type JobSortMode = 'best' | 'nearest' | 'reward';

export type CameraMode = 'chase' | 'pov' | 'hood' | 'far';

export type ControlScheme = 'buttons' | 'wheel' | 'joystick';

export type TimeOfDayPreset = 'auto' | 'day' | 'sunset' | 'night';

export type WeatherPreset = 'auto' | 'sunny' | 'rain';

export type RadioStation = 'off' | 'akdeniz' | 'nostalji' | 'lofi';

export type TransmissionMode = 'auto' | 'manual';

export type GearValue = -1 | 0 | 1 | 2 | 3 | 4 | 5;

export type SignalColor = 'green' | 'yellow' | 'red';

export type ShopId =
  | 'bim'
  | 'a101'
  | 'sok'
  | 'migros'
  | 'tahtakale'
  | 'manav'
  | 'tekel'
  | 'tekel_muratpasa'
  | 'tekel_lara';

export type OperatingPlaceType = 'official' | 'market' | 'mall' | 'tekel' | 'showroom' | 'sanayi';

export type WindowTintId = 'clear' | 'smoke' | 'limo' | 'ocean';

export type AutoGalleryTier = 'small_esnaf' | 'mid' | 'large_luxury';

export interface AutoShowroomLocation {
  id: string;
  name: string;
  dealerName: string;
  tier?: AutoGalleryTier;
  priceMultiplier?: number;
  maxBargainDiscountPct?: number;
  includesFreeLevel1Tune?: boolean;
  availableVehicles?: VehicleId[];
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  facingRotY: number;
  drivewayPos?: Vec2;
}

export type SanayiShopId =
  | 'motor_mekanik'
  | 'lastik_rot'
  | 'oto_elektrik'
  | 'kaporta_boya'
  | 'egzoz_plaka'
  | 'oto_yikama';

export interface SanayiShopDefinition {
  id: SanayiShopId;
  title: string;
  masterName: string;
  specialty: string;
  priceTL: number;
  perkLabel: string;
  accentColor: string;
}

export interface SanayiWorkshopLocation {
  id: string;
  name: string;
  masterName: string;
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  facingRotY: number;
  drivewayPos?: Vec2;
  shopCount?: number;
}

export interface ResidentialSiteDefinition {
  id: string;
  name: string;
  district: DistrictId;
  x: number;
  z: number;
  width: number;
  depth: number;
  facingRotY: number;
  drivewayPos: Vec2;
  hasPool: boolean;
  parkedCarsCount: number;
  wallColor: string;
}

export interface HighwayCorridor {
  id: 'west_kemer' | 'east_serik' | 'north_burdur';
  name: string;
  routeCode: string;
  destinations: string;
  speedLimitKmh: number;
  restStopName: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  restStopPos: Vec2;
  terminalPos: Vec2;
}

export interface HighwayExit {
  id: string;
  name: string;
  routeCode: string;
  destinations: string;
  x: number;
  z: number;
  rotY: number;
}

export interface MallDefinition {
  id: string;
  name: string;
  shortTitle: string;
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  accentColor: string;
}

export type HeldItemId = 'water' | 'ayran' | 'cola' | 'simit' | 'tost' | 'orange' | 'bag';

export interface ShopDefinition {
  id: ShopId;
  name: string;
  shortTitle: string;
  category: 'market' | 'discount' | 'greengrocer' | 'tekel';
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  facingRotY: number;
  brandColor: string;
  accentColor: string;
  shiftPayTL: number;
}

export interface ShopProduct {
  id: HeldItemId;
  name: string;
  subtitle: string;
  priceTL: number;
  hungerGain: number;
  thirstGain: number;
  uses: number;
  color: string;
}

export interface RealEstateOffice {
  id: string;
  name: string;
  brokerName: string;
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  facingRotY: number;
}

export interface ApartmentListing {
  id: string;
  buildingName: string;
  apartmentNo: string;
  district: DistrictId;
  address: string;
  rooms: string;
  areaM2: number;
  monthlyRentTL: number;
  depositTL: number;
  hasSeaView: boolean;
  hasBalcony: boolean;
  description: string;
  x: number;
  z: number;
  facingRotY: number;
  facadeColor: string;
  accentColor: string;
}

export interface GameSettings {
  controlScheme: ControlScheme;
  transmissionMode: TransmissionMode;
  steeringSensitivity: number; // 0.6 .. 1.5
  timePreset: TimeOfDayPreset;
  weatherPreset: WeatherPreset;
  radioStation: RadioStation;
  povHeightOffset: number; // -0.14 .. +0.18
  povZoomOffset: number; // -0.18 .. +0.18 (positive = closer to wheel/windshield)
  chaseHeightOffset: number; // -2.0 .. +4.5
  chaseZoomOffset: number; // -3.5 .. +5.5 (positive = closer to car)
  minimapFullView: boolean;
  muted: boolean;
}

export interface CareerDefinition {
  id: Exclude<CareerId, 'unemployed'>;
  title: string;
  companyTitle: string;
  branchName: string;
  subtitle: string;
  description: string;
  district: DistrictId;
  address: string;
  x: number;
  z: number;
  badgeColor: string;
  shortCode: string;
  payRangeLabel: string;
  perks: string[];
}

export interface EdsRadarZone {
  id: string;
  name: string;
  street: string;
  x: number;
  z: number;
  limitKmh: number;
  axis: 'x' | 'z';
}

export interface LiveTelemetry {
  x: number;
  z: number;
  heading: number; // radians, 0 = -Z (North)
  speedKmh: number;
  speedLimitKmh: number;
  gear: GearValue;
  rpm: number; // 0.8 .. 7.0 (x1000)
  headlightsOn: boolean;
  wipersOn: boolean;
  fuelL: number;
  fuelCapacityL: number;
  district: DistrictId;
  districtName?: string;
  currentStreet: string;
  nearFuelStation: boolean;
  nearTargetZone: boolean;
  nearCareerBranchId: Exclude<CareerId, 'unemployed'> | null;
  nearCareerBranchName: string | null;
  nearShopId: ShopId | null;
  nearShopName: string | null;
  insideShopId: ShopId | null;
  insideShopName: string | null;
  nearInteriorZone: 'shelf' | 'cashier' | 'exit' | null;
  nearRealEstateOffice: boolean;
  nearApartmentId: string | null;
  nearApartmentName: string | null;
  insideApartmentId: string | null;
  insideApartmentName: string | null;
  nearApartmentZone: 'hall_exit' | 'flat_door' | 'bed' | 'neighbor' | null;
  nearAutoShowroom: boolean;
  insideAutoShowroom: boolean;
  nearShowroomVehicleId: VehicleId | null;
  nearGalleryId?: string | null;
  nearSanayiWorkshop: boolean;
  insideSanayiWorkshop: boolean;
  nearSanayiComplexId?: string | null;
  nearSanayiZone: 'ekspertiz' | 'boya_modifiye' | 'yikama' | null;
  nearHighwayRestStop: string | null;
  nearClosedNotice: string | null;
  nearHighwayExit: string | null;
  nearMallName: string | null;
  insideMallId: string | null;
  insideMallName: string | null;
  nearOuterHubId: OuterHubId | null;
  nearOuterHubName: string | null;
  isOnFoot: boolean;
  isSprinting: boolean;
  nearVehicle: boolean;
  carryingPackage: boolean;
  isRaining: boolean;
  trafficSignalNS: SignalColor;
  trafficSignalEW: SignalColor;
  timeOfDayHours: number; // 0..24
  distanceToTargetM: number;
  guidance: TurnGuidance;
  routePoints: Vec2[];
}

export interface ControlInputs {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  handbrake: boolean;
  sprint?: boolean;
  moveX?: number; // -1..1 for on-foot joystick/strafe
  moveY?: number; // -1..1 for on-foot forward/back
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  subtitle: string;
  landmark: string;
  unlockCost: number;
  bonusMultiplier: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  center: Vec2;
  accentColor: string;
}

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  district: DistrictId;
  streetH: string;
  streetV: string;
}

export interface PoiLocation {
  id: string;
  name: string;
  address: string;
  street: string;
  district: DistrictId;
  x: number;
  z: number;
  nearestNodeId: string;
  category: 'shop' | 'depot' | 'landmark' | 'residence' | 'fuel';
  iconColor: string;
  shortCode: string;
}

export interface VehicleDefinition {
  id: VehicleId;
  vehicleKind: 'car' | 'moto';
  name: string;
  subtitle: string;
  plate: string;
  price: number;
  bodyColor: string;
  accentColor: string;
  baseTopSpeedKmh: number;
  baseAcceleration: number;
  baseCargoM3: number;
  baseFuelLiters: number;
  baseFragilityProtect: number; // 0..100
  length: number;
  width: number;
  height: number;
}

export interface VehicleUpgrades {
  engine: number; // 0..4
  suspension: number; // 0..4
  cargo: number; // 0..4
  fuelTank: number; // 0..4
}

export interface EffectiveVehicleStats {
  topSpeedKmh: number;
  acceleration: number;
  cargoM3: number;
  fuelCapacityL: number;
  fragilityProtectPct: number;
  tractionPct: number;
}

export interface DeliveryStop {
  poiId: string;
  name: string;
  address: string;
  street: string;
  district: DistrictId;
  x: number;
  z: number;
  completed: boolean;
}

export interface DeliveryJob {
  id: string;
  careerType?: Exclude<CareerId, 'unemployed'>;
  isTouristExpress?: boolean;
  companyName: string;
  shortCode: string;
  iconColor: string;
  description: string;
  pickup: DeliveryStop;
  stops: DeliveryStop[];
  baseReward: number;
  expressBonusPct: number;
  isExpress: boolean;
  isFragile: boolean;
  volumeM3: number;
  timeLimitSec: number;
  distanceToPickupM: number;
  routeDistanceM: number;
}

export interface ActiveDelivery {
  job: DeliveryJob;
  phase: 'pickup' | 'dropoff';
  currentStopIndex: number;
  remainingSec: number;
  cargoIntegrity: number; // 0..100
  startedAtMs: number;
}

export interface TurnGuidance {
  streetName: string;
  distanceM: number;
  direction: 'straight' | 'left' | 'right' | 'uturn' | 'arrive';
  label: string;
}

export interface CourierDriver {
  id: string;
  name: string;
  district: DistrictId;
  vehicleName: string;
  hireCost: number;
  incomePerMinute: number;
  hired: boolean;
}

export interface GameMessage {
  id: string;
  sender: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  rewardTag?: string;
}

export interface GameMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardMoney: number;
  claimed: boolean;
  metric: 'deliveries' | 'earnings' | 'upgrades' | 'districts' | 'drivers';
}

export type MallFoodItemId = 'antalya_piyaz' | 'iskender_menu' | 'yanik_dondurma' | 'akdeniz_kahve';
export type CourierGearId = 'pro_thermal_bag' | 'smart_gps_glasses' | 'fast_powerbank';
export type HomeUpgradeId = 'ortho_bed_ac' | 'espresso_minibar' | 'smart_fiber_office';

export interface MallFoodItem {
  id: MallFoodItemId;
  name: string;
  restaurant: string;
  subtitle: string;
  priceTL: number;
  hungerGain: number;
  thirstGain: number;
  energyGain: number;
}

export interface CourierGearItem {
  id: CourierGearId;
  name: string;
  storeName: string;
  subtitle: string;
  priceTL: number;
  tipBonusPct: number;
  fragilityBonusPct: number;
}

export interface HomeUpgradeItem {
  id: HomeUpgradeId;
  name: string;
  storeName: string;
  subtitle: string;
  priceTL: number;
  perkDescription: string;
}

export interface ScenicLandmark {
  id: 'kaleici_marina' | 'konyaalti_varyant' | 'duden_selalesi';
  name: string;
  shortTitle: string;
  district: DistrictId;
  description: string;
  x: number;
  z: number;
}

export type OuterHubId = 'hub_kemer_kumluca' | 'hub_serik_alanya' | 'hub_korkuteli_cubukbeli';

export type RegionalContractId =
  | 'reg_kumluca_sera'
  | 'reg_kemer_marina'
  | 'reg_belek_vip_otel'
  | 'reg_alanya_tropikal'
  | 'reg_korkuteli_soguk_zincir'
  | 'reg_cubukbeli_sanayi';

export type HighwaySpecialtyId =
  | 'kumluca_portakal_gozleme'
  | 'kemer_deniz_levrek'
  | 'serik_kofte_piyaz'
  | 'alanya_muzlu_tatli'
  | 'korkuteli_sis_yanik_dondurma'
  | 'cubukbeli_yayla_corba';

export type IntercityRouteId =
  | 'route_burdur_isparta'
  | 'route_mugla_fethiye'
  | 'route_konya_karaman'
  | 'route_mersin_adana';

export interface OuterDistrictHub {
  id: OuterHubId;
  name: string;
  shortTitle: string;
  corridorCode: 'D400-B' | 'D400-D' | 'D650';
  coveredDistricts: string;
  description: string;
  x: number;
  z: number;
  highwayEntryPos: Vec2;
  accentColor: string;
}

export interface RegionalHighwayContract {
  id: RegionalContractId;
  hubId: OuterHubId;
  title: string;
  originName: string;
  destinationName: string;
  cargoDescription: string;
  distanceKmLabel: string;
  targetX: number;
  targetZ: number;
  basePayoutTL: number;
  xpReward: number;
  commercialVanBonusPct: number;
}

export interface HighwayRestSpecialty {
  id: HighwaySpecialtyId;
  hubId: OuterHubId;
  name: string;
  restStopName: string;
  subtitle: string;
  priceTL: number;
  hungerGain: number;
  thirstGain: number;
  energyGain: number;
}

export interface IntercityFleetRoute {
  id: IntercityRouteId;
  hubId: OuterHubId;
  name: string;
  highwayCode: string;
  citiesLabel: string;
  description: string;
  openCostTL: number;
  passiveIncomePerMinTL: number;
}

export interface CompanyState {
  phone: PhoneState;
  social: SocialState;
  injury: InjuryState;
  security: SecurityState;
  underground: UndergroundState;
  name: string;
  activeCareer: CareerId;
  appliedCareers: Array<Exclude<CareerId, 'unemployed'>>;
  money: number;
  xp: number;
  level: number;
  totalDeliveries: number;
  totalEarnings: number;
  totalUpgrades: number;
  totalFinesPaid: number;
  unlockedDistricts: DistrictId[];
  ownedVehicles: VehicleId[];
  activeVehicleId: VehicleId;
  upgradesByVehicle: Record<VehicleId, VehicleUpgrades>;
  customPaintByVehicle: Partial<Record<VehicleId, string>>;
  customRimByVehicle: Partial<Record<VehicleId, string>>;
  customTintByVehicle: Partial<Record<VehicleId, WindowTintId>>;
  customPlateByVehicle: Partial<Record<VehicleId, string>>;
  vehicleHealthByVehicle: Record<VehicleId, number>; // 0..100%
  vehicleDirtByVehicle: Record<VehicleId, number>; // 0..100%
  negotiatedVehicleDiscounts: Partial<Record<VehicleId, number>>; // legacy/main gallery
  negotiatedDiscountsByGallery?: Record<string, Partial<Record<VehicleId, number>>>;
  currentFuelL: number;
  inventory?: InventoryState;
  drivers: CourierDriver[];
  messages: GameMessage[];
  missions: GameMission[];
  gameClockMinutes: number; // e.g., 785 = 13:05
  hunger: number; // 0..100
  thirst: number; // 0..100
  energy: number; // 0..100
  heldItem: HeldItemId | null;
  heldItemUses: number;
  shopShiftCount: number;
  rentedApartmentId: string | null;
  negotiatedDiscountsByApt: Record<string, number>;
  totalRentPaid: number;
  sleepCount: number;
  ownedCourierGear: CourierGearId[];
  ownedHomeUpgrades: HomeUpgradeId[];
  activeRegionalContractId: RegionalContractId | null;
  completedRegionalContracts: number;
  unlockedIntercityRoutes: IntercityRouteId[];
}
