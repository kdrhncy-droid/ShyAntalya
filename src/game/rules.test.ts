import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyForCareer,
  applyTrafficFine,
  applyVehicleWear,
  buyOrSelectVehicle,
  buyShopProduct,
  calculateDeliveryPayout,
  claimMissionReward,
  completeDeliveryInState,
  computeProgressiveSteer,
  computeTurnGuidance,
  computeVehicleRpm,
  consumeHeldItem,
  createInitialCompanyState,
  findRoadPath,
  generateJobOffers,
  getDayNightLighting,
  getEffectiveApartmentPrice,
  getEffectiveVehiclePrice,
  getGearLabel,
  getHighwayCorridorAt,
  getOperatingStatus,
  getPassiveIncomePerMinute,
  getShopOperatingType,
  getTrafficLightState,
  getUpgradeCost,
  getVehicleRepairCost,
  getVehicleStats,
  hireDriver,
  isMotorcycle,
  isWeatherRaining,
  negotiateApartmentRent,
  negotiateShowroomVehicle,
  offsetPathToRightLane,
  purchaseUpgrade,
  refuelVehicle,
  rentApartment,
  repairVehicleAtSanayi,
  setVehicleCustomPaint,
  setVehicleCustomPlate,
  setVehicleCustomTint,
  shiftManualGear,
  sleepInApartment,
  sortJobOffers,
  stepSurvivalNeeds,
  stepVehicleLongitudinal,
  takeHighwayRestBreak,
  unlockDistrict,
  washVehicleAtSanayi,
  workShopShift,
  buyCourierGear,
  buyHomeUpgrade,
  buyMallFoodItem,
  getCourierGearFragilityBonus,
  getCourierGearTipMultiplier,
  getHomePassiveMultiplier,
  workMallShift,
  buyHighwayRestSpecialty,
  buyOrSelectVehicleAtGallery,
  completeRegionalHighwayContract,
  getActiveRegionalContract,
  getGalleryVehiclePricing,
  getIntercityRoutePassiveBonusTL,
  getNearestRoadDrivewayPoint,
  negotiateGalleryVehicle,
  performSanayiShopService,
  refuelAtHighwayTerminal,
  startRegionalHighwayContract,
  unlockIntercityFleetRoute,
} from './rules';
import {
  ANTALYA_AUTO_GALLERIES,
  ANTALYA_RESIDENTIAL_SITES,
  ANTALYA_SANAYI_COMPLEXES,
  DOGU_GARAJI_COMPLEX,
  SANAYI_SPECIALIST_SHOPS,
} from './buildings/buildingsData';
import {
  CITY_SIDEWALK_PEDESTRIAN_SPECS,
  filterNonOverlappingLamps,
} from './details/cityDetailsBuilder';
import {
  COURIER_GEAR_ITEMS,
  HOME_UPGRADE_ITEMS,
  MALL_FOOD_MENU,
  SCENIC_LANDMARKS,
} from './phase2Data';
import {
  HIGHWAY_REST_SPECIALTIES,
  INTERCITY_FLEET_ROUTES,
  OUTER_DISTRICT_HUBS,
  REGIONAL_HIGHWAY_CONTRACTS,
} from './phase3Data';
import {
  ANTALYA_APARTMENTS,
  ANTALYA_MALLS,
  ANTALYA_SHOPS,
  APARTMENT_MAP,
  AUTO_SHOWROOM,
  CAREER_JOBS,
  DELIVERY_POIS,
  DISTRICTS,
  FUEL_STATIONS,
  HIGHWAY_CORRIDORS,
  HIGHWAY_EXITS,
  POI_LOCATIONS,
  REAL_ESTATE_OFFICE,
  RIGHT_LANE_OFFSET,
  ROAD_X,
  ROAD_Z,
  SANAYI_WORKSHOP,
  VEHICLES,
} from './antalyaData';

test('Antalya road pathfinding connects Muratpasa to Lara cleanly', () => {
  const path = findRoadPath({ x: 0, z: 0 }, { x: 312, z: 290 });
  assert.ok(path.length >= 4, 'Expanded Antalya path should span multiple intersections');
  assert.equal(path[0].x, 0);
  assert.equal(path[0].z, 0);
  const last = path[path.length - 1];
  assert.equal(last.x, 312);
  assert.equal(last.z, 290);
});

test('Turn guidance reports arrival when close to destination and directional turn along corners', () => {
  const arrive = computeTurnGuidance(
    { x: 10, z: 10 },
    0,
    [
      { x: 10, z: 10 },
      { x: 12, z: 22 },
    ],
    'ATATÜRK CADDESİ'
  );
  assert.equal(arrive.direction, 'arrive');

  const turn = computeTurnGuidance(
    { x: 0, z: 0 },
    0,
    [
      { x: 0, z: 0 },
      { x: 0, z: -55 },
      { x: -60, z: -55 },
    ],
    'CUMHURİYET CD.'
  );
  assert.equal(turn.direction, 'left');
  assert.ok(turn.label.includes('sola dön'));
});

test('Vehicle upgrades increase effective stats and deduct TL accurately', () => {
  const s0 = createInitialCompanyState();
  s0.money = 5000;
  const before = getVehicleStats(s0);
  const cost = getUpgradeCost('engine', 0);

  const res = purchaseUpgrade(s0, 'engine');
  assert.equal(res.ok, true);
  assert.equal(res.nextState.money, 5000 - cost);

  const after = getVehicleStats(res.nextState);
  assert.ok(after.topSpeedKmh > before.topSpeedKmh);
  assert.equal(res.nextState.totalUpgrades, 1);

  const cargoRes = purchaseUpgrade(res.nextState, 'cargo');
  assert.equal(cargoRes.ok, true);
  const afterCargo = getVehicleStats(cargoRes.nextState);
  assert.equal(afterCargo.cargoM3, Number((before.cargoM3 + 1.2).toFixed(1)));
});

test('Job offers stay within unlocked districts and sort properly', () => {
  const s0 = createInitialCompanyState();
  const offers = generateJobOffers(s0, { x: 0, z: 0 }, 42);
  assert.equal(offers.length, 6);
  for (const job of offers) {
    assert.ok(
      s0.unlockedDistricts.includes(job.pickup.district),
      'Pickup district must be unlocked'
    );
    for (const st of job.stops) {
      assert.ok(
        s0.unlockedDistricts.includes(st.district),
        'Stop district must be unlocked'
      );
    }
  }

  const byReward = sortJobOffers(offers, 'reward');
  assert.ok(byReward[0].baseReward >= byReward[byReward.length - 1].baseReward);

  const byNearest = sortJobOffers(offers, 'nearest');
  assert.ok(
    byNearest[0].distanceToPickupM <= byNearest[byNearest.length - 1].distanceToPickupM
  );
});

test('Completing a delivery pays express bonus, updates missions, and allows claiming reward', () => {
  const s0 = createInitialCompanyState();
  const offers = generateJobOffers(s0, { x: 0, z: 0 }, 7);
  const expressJob = offers.find((j) => j.isExpress) ?? offers[0];
  const active = {
    job: expressJob,
    phase: 'dropoff' as const,
    currentStopIndex: expressJob.stops.length - 1,
    remainingSec: 120,
    cargoIntegrity: 100,
    startedAtMs: 0,
  };

  const payout = calculateDeliveryPayout(active);
  assert.ok(payout.total >= expressJob.baseReward);

  const { nextState } = completeDeliveryInState(s0, active);
  assert.equal(nextState.totalDeliveries, 1);
  assert.equal(nextState.money, s0.money + payout.total);

  const firstMission = nextState.missions.find((m) => m.id === 'mis_first_delivery');
  assert.ok(firstMission);
  assert.equal(firstMission.progress, 1);

  const claimed = claimMissionReward(nextState, 'mis_first_delivery');
  assert.equal(claimed.ok, true);
  assert.equal(claimed.nextState.money, nextState.money + firstMission.rewardMoney);
});

test('All 5 Antalya districts start unlocked for free and company can hire drivers, buy vehicles, and refuel', () => {
  const s0 = createInitialCompanyState();
  assert.equal(s0.unlockedDistricts.length, 5);
  assert.ok(s0.unlockedDistricts.includes('muratpasa'));
  assert.ok(s0.unlockedDistricts.includes('kaleici'));
  assert.ok(s0.unlockedDistricts.includes('konyaalti'));
  assert.ok(s0.unlockedDistricts.includes('lara'));
  assert.ok(s0.unlockedDistricts.includes('kepez'));

  // All 5 Antalya districts have 0 TL unlock cost and start unlocked
  for (const d of DISTRICTS) {
    assert.equal(d.unlockCost, 0, `${d.id} must be free`);
    assert.ok(s0.unlockedDistricts.includes(d.id), `${d.id} must start unlocked`);
  }

  s0.money = 20000;
  s0.currentFuelL = 10;
  const distRes = unlockDistrict(s0, 'konyaalti');
  assert.equal(distRes.ok, false);
  assert.equal(distRes.nextState.money, 20000);

  // Can hire a Konyaaltı driver immediately without paying a district unlock fee
  const drvRes = hireDriver(s0, 'drv_emre');
  assert.equal(drvRes.ok, true);
  assert.ok(getPassiveIncomePerMinute(drvRes.nextState) > 0);

  const vehRes = buyOrSelectVehicle(drvRes.nextState, 'doblo');
  assert.equal(vehRes.ok, true);
  assert.equal(vehRes.nextState.activeVehicleId, 'doblo');

  const lowFuelState = { ...vehRes.nextState, currentFuelL: 12 };
  const refuelRes = refuelVehicle(lowFuelState);
  assert.equal(refuelRes.ok, true);
  assert.ok(refuelRes.nextState.currentFuelL > 50);
});

test('Day-night lighting transitions smoothly between day, sunset, and night', () => {
  const day = getDayNightLighting(13 * 60, 'day');
  const sunset = getDayNightLighting(19 * 60, 'sunset');
  const night = getDayNightLighting(23 * 60, 'night');

  assert.equal(day.phaseLabel, 'Öğle');
  assert.equal(day.nightFactor, 0);
  assert.equal(sunset.phaseLabel, 'Gün Batımı');
  assert.ok(sunset.sunsetFactor > 0.5);
  assert.equal(night.phaseLabel, 'Gece');
  assert.equal(night.nightFactor, 1);
  assert.ok(night.sunIntensity < day.sunIntensity);
});

test('Progressive steering damps sharpness at higher speed and respects sensitivity', () => {
  const slowSteer = Math.abs(computeProgressiveSteer(1, 5, 1.0));
  const fastSteer = Math.abs(computeProgressiveSteer(1, 25, 1.0));
  const highSens = Math.abs(computeProgressiveSteer(1, 5, 1.4));

  assert.ok(slowSteer > fastSteer, 'High speed should gently damp steering angle');
  assert.ok(highSens > slowSteer, 'Higher sensitivity should increase steering authority');
});

test('Doğu Garajı landmark POI exists and routes cleanly from Muratpaşa', () => {
  const dogu = POI_LOCATIONS.find((p) => p.id === 'poi_dogu_garaji');
  assert.ok(dogu);
  const path = findRoadPath({ x: -3.2, z: 38 }, dogu);
  assert.ok(path.length >= 2);
});

test('All 07 Akaryakıt fuel stations sit completely off-road with generous clearance', () => {
  assert.ok(FUEL_STATIONS.length >= 4, 'Expanded Antalya should have 4+ fuel stations');
  for (const fs of FUEL_STATIONS) {
    for (const rx of ROAD_X) {
      assert.ok(
        Math.abs(fs.x - rx) >= 18,
        `${fs.id} must be at least 18m clear of road x=${rx} (got ${Math.abs(fs.x - rx)})`
      );
    }
    for (const rz of ROAD_Z) {
      assert.ok(
        Math.abs(fs.z - rz) >= 18,
        `${fs.id} must be at least 18m clear of road z=${rz} (got ${Math.abs(fs.z - rz)})`
      );
    }
  }
});

test('Right-lane navigation offset places route in Turkish right-hand lane without double-offsetting player', () => {
  const centerline = [
    { x: 0, z: 0 },
    { x: 0, z: 100 },
    { x: 110, z: 100 },
    { x: 110, z: 200 },
  ];
  const rightLane = offsetPathToRightLane(centerline, RIGHT_LANE_OFFSET);
  // Southbound (+Z) right-hand lane is -X (-3.2)
  assert.ok(rightLane[0].x < -2.5, 'Centerline start should shift to right lane');
  assert.ok(rightLane[1].x < -2.5 && rightLane[1].z > 102, 'Corner should miter into southbound+eastbound right lanes');
  // Eastbound (+X) right-hand lane is +Z (+103.2)
  assert.ok(rightLane[2].z > 102 && rightLane[2].x < 108, 'Next corner should miter cleanly');

  // If player is already at x=-3.2 (right lane), start should NOT double-offset to -6.4
  const fromRightLane = offsetPathToRightLane(
    [
      { x: -RIGHT_LANE_OFFSET, z: 38 },
      { x: 0, z: 100 },
      { x: 18, z: 112 },
    ],
    RIGHT_LANE_OFFSET
  );
  assert.equal(fromRightLane[0].x, -RIGHT_LANE_OFFSET);
});

test('Vehicle longitudinal physics builds smooth momentum, coasts naturally, and stops before reversing', () => {
  let st = { speed: 0, throttleSmooth: 0, brakeSmooth: 0, reverseHoldSec: 0 };
  // Accelerate for 0.5s: should build smooth momentum, NOT jump instantly to top speed
  for (let i = 0; i < 25; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      dt: 0.02,
    });
  }
  assert.ok(st.speed > 1.2 && st.speed < 6.0, `Expected smooth launch speed, got ${st.speed}`);

  // Accelerate up to cruising speed (~18 m/s), then release gas and coast for 1.0s
  for (let i = 0; i < 150; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      dt: 0.02,
    });
  }
  const cruiseSpeed = st.speed;
  assert.ok(cruiseSpeed > 15, 'Should reach cruising speed');

  for (let i = 0; i < 50; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 0,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      dt: 0.02,
    });
  }
  assert.ok(
    st.speed < cruiseSpeed && st.speed > cruiseSpeed * 0.72,
    `Car should coast smoothly on momentum (cruise=${cruiseSpeed.toFixed(1)}, after 1s=${st.speed.toFixed(1)})`
  );

  // Brief brake tap from forward speed should slow down without snapping backward
  st = stepVehicleLongitudinal(
    { speed: 2.0, throttleSmooth: 0, brakeSmooth: 0.5, reverseHoldSec: 0 },
    {
      throttle: 0,
      brake: 1,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      dt: 0.05,
    }
  );
  assert.ok(st.speed >= 0 && st.speed < 2.0, 'Braking forward motion should never snap negative');
});

test('Player starts unemployed and can apply for Antalya careers via phone or branch with branch bonus', () => {
  const s0 = createInitialCompanyState();
  assert.equal(s0.activeCareer, 'unemployed');
  assert.equal(CAREER_JOBS.length, 4);

  // Applying via phone activates career immediately
  const phoneRes = applyForCareer(s0, 'taksi', false);
  assert.equal(phoneRes.ok, true);
  assert.equal(phoneRes.nextState.activeCareer, 'taksi');
  assert.equal(phoneRes.nextState.money, s0.money);

  const taxiOffers = generateJobOffers(phoneRes.nextState, { x: 0, z: 0 }, 5);
  assert.equal(taxiOffers.length, 6);
  assert.ok(taxiOffers.every((j) => j.careerType === 'taksi'));

  // Visiting a new branch grants +150 TL branch signup bonus
  const branchRes = applyForCareer(phoneRes.nextState, 'kurye', true);
  assert.equal(branchRes.nextState.activeCareer, 'kurye');
  assert.equal(branchRes.nextState.money, phoneRes.nextState.money + 150);
});

test('Traffic light cycle guarantees orthogonal NS/EW mutual exclusion and smooth yellow transitions', () => {
  const t0 = getTrafficLightState(2);
  assert.equal(t0.ns, 'green');
  assert.equal(t0.ew, 'red');

  const t1 = getTrafficLightState(11.5);
  assert.equal(t1.ns, 'yellow');
  assert.equal(t1.ew, 'red');

  const t2 = getTrafficLightState(16);
  assert.equal(t2.ns, 'red');
  assert.equal(t2.ew, 'green');

  const t3 = getTrafficLightState(24.8);
  assert.equal(t3.ns, 'red');
  assert.equal(t3.ew, 'yellow');
});

test('Weather presets, custom paint, and EDS speed fines behave cleanly', () => {
  assert.equal(isWeatherRaining(13 * 60, 'sunny'), false);
  assert.equal(isWeatherRaining(13 * 60, 'rain'), true);
  assert.equal(isWeatherRaining(16.5 * 60, 'auto'), true);
  assert.equal(isWeatherRaining(12.0 * 60, 'auto'), false);

  const s0 = createInitialCompanyState();
  const painted = setVehicleCustomPaint(s0, 'sahin', '#DC2626');
  assert.equal(painted.customPaintByVehicle.sahin, '#DC2626');

  const fined = applyTrafficFine(painted, 150);
  assert.equal(fined.money, s0.money - 150);
  assert.equal(fined.totalFinesPaid, 150);
});

test('Manual transmission supports R, N, 1-5 gear speed bands, RPM curves, and safe shifting', () => {
  assert.equal(getGearLabel(-1), 'R');
  assert.equal(getGearLabel(0), 'N');
  assert.equal(getGearLabel(3), '3');
  assert.equal(shiftManualGear(1, 1), 2);
  assert.equal(shiftManualGear(5, 1), 5);
  assert.equal(shiftManualGear(-1, -1), -1);

  // Neutral: pressing throttle should NOT accelerate forward
  let st = { speed: 0, throttleSmooth: 0, brakeSmooth: 0, reverseHoldSec: 0 };
  for (let i = 0; i < 30; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      transmissionMode: 'manual',
      manualGear: 0,
      dt: 0.02,
    });
  }
  assert.equal(st.speed, 0);
  assert.ok(computeVehicleRpm(0, 0, 30, 1) > 3.5, 'Neutral throttle should rev RPM');

  // 1st gear caps cleanly around its gear band (~27% of top speed = 8.1 m/s)
  for (let i = 0; i < 120; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      transmissionMode: 'manual',
      manualGear: 1,
      dt: 0.02,
    });
  }
  assert.ok(st.speed > 6.5 && st.speed <= 8.25, `1st gear speed should top out around 8.1 m/s, got ${st.speed}`);

  // Shifting to 3rd lets the car climb higher cleanly
  for (let i = 0; i < 120; i++) {
    st = stepVehicleLongitudinal(st, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      transmissionMode: 'manual',
      manualGear: 3,
      dt: 0.02,
    });
  }
  assert.ok(st.speed > 14, `3rd gear should accelerate beyond 1st gear cap, got ${st.speed}`);

  // Reverse gear drives backward when throttle is pressed
  let rev = { speed: 0, throttleSmooth: 0, brakeSmooth: 0, reverseHoldSec: 0 };
  for (let i = 0; i < 40; i++) {
    rev = stepVehicleLongitudinal(rev, {
      throttle: 1,
      brake: 0,
      handbrake: false,
      hasFuel: true,
      maxSpeedMs: 30,
      baseAccelMs2: 6.4,
      transmissionMode: 'manual',
      manualGear: -1,
      dt: 0.02,
    });
  }
  assert.ok(rev.speed < -2.0, `Manual Reverse + throttle should move backward, got ${rev.speed}`);
});

test('Expanded 11x11 Antalya metropolis connects Hurma to Aksu Havalimanı and keeps all 8 fuel stations off-road', () => {
  assert.equal(ROAD_X.length, 11);
  assert.equal(ROAD_Z.length, 11);
  assert.equal(FUEL_STATIONS.length, 8);
  const crossCity = findRoadPath({ x: -582, z: 528 }, { x: 582, z: -86 });
  assert.ok(crossCity.length >= 10, `Cross-Antalya path should span 11x11 boulevards, got ${crossCity.length}`);
});

test('Duplicate application to already-active career is strictly locked (zero extra bonus or messages)', () => {
  const s0 = createInitialCompanyState();
  const res1 = applyForCareer(s0, 'kurye', false);
  assert.equal(res1.ok, true);
  assert.equal(res1.nextState.activeCareer, 'kurye');

  const msgCountBefore = res1.nextState.messages.length;
  const moneyBefore = res1.nextState.money;

  // Trying to apply again (online OR via branch) to the active career must return ok: false
  const dupPhone = applyForCareer(res1.nextState, 'kurye', false);
  assert.equal(dupPhone.ok, false);
  assert.equal(dupPhone.nextState.money, moneyBefore);
  assert.equal(dupPhone.nextState.messages.length, msgCountBefore);

  const dupBranch = applyForCareer(res1.nextState, 'kurye', true);
  assert.equal(dupBranch.ok, false);
  assert.equal(dupBranch.nextState.money, moneyBefore);
  assert.equal(dupBranch.nextState.messages.length, msgCountBefore);
});

test('Courier motorcycles (125cc & Maxi-Scooter) buy, upgrade, and grant +15% hot delivery express bonus', () => {
  const s0 = createInitialCompanyState();
  s0.money = 12000;
  assert.equal(isMotorcycle('sahin'), false);
  assert.equal(isMotorcycle('moto_scooter'), true);
  assert.equal(isMotorcycle('moto_maxi'), true);

  const buyRes = buyOrSelectVehicle(s0, 'moto_scooter');
  assert.equal(buyRes.ok, true);
  assert.equal(buyRes.nextState.activeVehicleId, 'moto_scooter');

  const baseStats = getVehicleStats(buyRes.nextState);
  assert.equal(baseStats.fuelCapacityL, 14);
  assert.equal(baseStats.cargoM3, 0.9);

  const upgCargo = purchaseUpgrade(buyRes.nextState, 'cargo');
  assert.equal(upgCargo.ok, true);
  assert.equal(getVehicleStats(upgCargo.nextState).cargoM3, 1.3);

  // Express delivery payouts get an extra 15% agility bonus on motorcycles via completeDeliveryInState
  const offers = generateJobOffers(upgCargo.nextState, { x: 0, z: 0 }, 9);
  const expressJob = { ...(offers[0]), careerType: 'yemek' as const, isExpress: true, expressBonusPct: 25, baseReward: 200 };
  const deliverySample = {
    job: expressJob,
    phase: 'dropoff' as const,
    currentStopIndex: 0,
    remainingSec: 90,
    cargoIntegrity: 100,
    startedAtMs: 0,
  };
  const { payout: payoutMoto } = completeDeliveryInState(upgCargo.nextState, deliverySample);
  const carState = { ...upgCargo.nextState, activeVehicleId: 'sahin' as const };
  const { payout: payoutCar } = completeDeliveryInState(carState, deliverySample);
  assert.equal(payoutMoto.expressBonus, payoutCar.expressBonus + 30);
});

test('All career branches, enterable Antalya shops, fuel stations, and delivery POIs remain cleanly off-road', () => {
  assert.equal(ANTALYA_SHOPS.length, 9);

  for (const branch of CAREER_JOBS) {
    const minX = Math.min(...ROAD_X.map((rx) => Math.abs(branch.x - rx)));
    const minZ = Math.min(...ROAD_Z.map((rz) => Math.abs(branch.z - rz)));
    assert.ok(minX >= 18, `Career branch ${branch.id} X clearance must be >=18m (got ${minX})`);
    assert.ok(minZ >= 18, `Career branch ${branch.id} Z clearance must be >=18m (got ${minZ})`);
  }

  for (const shop of ANTALYA_SHOPS) {
    const minX = Math.min(...ROAD_X.map((rx) => Math.abs(shop.x - rx)));
    const minZ = Math.min(...ROAD_Z.map((rz) => Math.abs(shop.z - rz)));
    assert.ok(minX >= 18, `Shop ${shop.id} X clearance must be >=18m (got ${minX})`);
    assert.ok(minZ >= 18, `Shop ${shop.id} Z clearance must be >=18m (got ${minZ})`);
  }

  for (const poi of DELIVERY_POIS) {
    // Intercity highway terminal POIs sit directly at the ends of D400/D650 highway corridors outside the city grid
    if (Math.abs(poi.x) > 650 || Math.abs(poi.z) > 650) continue;
    const minX = Math.min(...ROAD_X.map((rx) => Math.abs(poi.x - rx)));
    const minZ = Math.min(...ROAD_Z.map((rz) => Math.abs(poi.z - rz)));
    assert.ok(minX >= 14, `POI ${poi.id} X clearance must be >=14m (got ${minX})`);
    assert.ok(minZ >= 14, `POI ${poi.id} Z clearance must be >=14m (got ${minZ})`);
  }
});

test('Survival needs, retail shop purchases, visible held-item consumption, and cashier shifts work cleanly', () => {
  const decayed = stepSurvivalNeeds(100, 100, 10, true);
  assert.ok(decayed.hunger < 100 && decayed.thirst < decayed.hunger);

  const s0 = createInitialCompanyState();
  s0.money = 200;
  s0.hunger = 50;
  s0.thirst = 30;

  const buyRes = buyShopProduct(s0, 'water');
  assert.equal(buyRes.ok, true);
  assert.equal(buyRes.nextState.money, 188);
  assert.equal(buyRes.nextState.heldItem, 'water');
  assert.equal(buyRes.nextState.heldItemUses, 1);
  assert.ok(buyRes.nextState.thirst > 30);

  const consumeRes = consumeHeldItem(buyRes.nextState);
  assert.equal(consumeRes.consumed, true);
  assert.equal(consumeRes.finished, true);
  assert.equal(consumeRes.nextState.heldItem, null);
  assert.equal(consumeRes.nextState.heldItemUses, 0);
  assert.ok(consumeRes.nextState.thirst > buyRes.nextState.thirst);

  const shiftRes = workShopShift(consumeRes.nextState, 'bim');
  assert.equal(shiftRes.pay, 165);
  assert.equal(shiftRes.nextState.money, 188 + 165);
  assert.equal(shiftRes.nextState.shopShiftCount, 1);
  assert.equal(shiftRes.nextState.xp, consumeRes.nextState.xp + 25);
});

test('Real estate office and all 6 Antalya apartments stay cleanly off-road with location-based rent tiers', () => {
  assert.equal(ANTALYA_APARTMENTS.length, 6);

  const reMinX = Math.min(...ROAD_X.map((rx) => Math.abs(REAL_ESTATE_OFFICE.x - rx)));
  const reMinZ = Math.min(...ROAD_Z.map((rz) => Math.abs(REAL_ESTATE_OFFICE.z - rz)));
  assert.ok(reMinX >= 18 && reMinZ >= 18, '07 Akdeniz Emlak must stay off-road');

  for (const apt of ANTALYA_APARTMENTS) {
    const minX = Math.min(...ROAD_X.map((rx) => Math.abs(apt.x - rx)));
    const minZ = Math.min(...ROAD_Z.map((rz) => Math.abs(apt.z - rz)));
    assert.ok(minX >= 18, `Apartment ${apt.id} X clearance must be >=18m (got ${minX})`);
    assert.ok(minZ >= 18, `Apartment ${apt.id} Z clearance must be >=18m (got ${minZ})`);
  }

  // Location-based pricing: Kepez economic < Muratpasa central < Kaleici boutique < Konyaalti coast < Lara luxury
  assert.ok(
    APARTMENT_MAP.apt_kepez.monthlyRentTL < APARTMENT_MAP.apt_muratpasa.monthlyRentTL &&
      APARTMENT_MAP.apt_muratpasa.monthlyRentTL < APARTMENT_MAP.apt_kaleici.monthlyRentTL &&
      APARTMENT_MAP.apt_kaleici.monthlyRentTL < APARTMENT_MAP.apt_konyaalti.monthlyRentTL &&
      APARTMENT_MAP.apt_konyaalti.monthlyRentTL < APARTMENT_MAP.apt_lara.monthlyRentTL,
    'Apartment rent must scale realistically by Antalya location'
  );
});

test('Broker negotiation discounts rent, renting sets home apartment, and sleeping restores energy & advances time', () => {
  const s0 = createInitialCompanyState();
  s0.energy = 24;
  s0.hunger = 25;
  s0.thirst = 20;

  // Cannot sleep before renting
  const sleepFail = sleepInApartment(s0);
  assert.equal(sleepFail.ok, false);

  // Negotiate twice with Fikret Bey on Muratpasa apartment (10% -> 15% + 0 deposit)
  const neg1 = negotiateApartmentRent(s0, 'apt_muratpasa');
  assert.equal(neg1.ok, true);
  assert.equal(neg1.discountPct, 10);

  const neg2 = negotiateApartmentRent(neg1.nextState, 'apt_muratpasa');
  assert.equal(neg2.ok, true);
  assert.equal(neg2.discountPct, 15);
  const price = getEffectiveApartmentPrice(neg2.nextState, 'apt_muratpasa');
  assert.equal(price.depositTL, 0);
  assert.equal(price.rentTL, Math.round(950 * 0.85));

  // Rent the negotiated apartment (from 50.000 TL starting balance)
  const rentRes = rentApartment(neg2.nextState, 'apt_muratpasa');
  assert.equal(rentRes.ok, true);
  assert.equal(rentRes.nextState.rentedApartmentId, 'apt_muratpasa');
  assert.equal(rentRes.nextState.money, 50000 - price.totalDueTL);

  // Duplicate lease on same apartment is blocked
  const dupRent = rentApartment(rentRes.nextState, 'apt_muratpasa');
  assert.equal(dupRent.ok, false);

  // Sleep inside rented apartment: restores energy to 100%, advances clock by 7 hours (+420 min)
  const sleepOk = sleepInApartment(rentRes.nextState);
  assert.equal(sleepOk.ok, true);
  assert.equal(sleepOk.nextState.energy, 100);
  assert.ok(sleepOk.nextState.hunger >= 42 && sleepOk.nextState.thirst >= 42);
  assert.equal(sleepOk.nextState.sleepCount, 1);
  assert.equal(sleepOk.nextState.gameClockMinutes, (s0.gameClockMinutes + 420) % 1440);
});

test('50.000 TL initial cash, boosted vehicle speeds, operating hours (7/24 Tekel vs closed night offices/markets), malls & highway exits', () => {
  const s0 = createInitialCompanyState();
  assert.equal(s0.money, 50000);

  // All 6 vehicles can be tested comfortably from 50k cash and have brisk boosted speeds
  for (const v of VEHICLES) {
    assert.ok(v.baseTopSpeedKmh >= 130, `${v.id} speed boosted (${v.baseTopSpeedKmh})`);
    assert.ok(v.baseAcceleration >= 8.0, `${v.id} accel boosted (${v.baseAcceleration})`);
    assert.ok(v.price <= 25000, `${v.id} affordable with 50k start`);
  }

  // Operating hours check: midday (13:05) -> all open; late night (23:30 or night preset) -> only Tekel open!
  assert.equal(getOperatingStatus('official', 13 * 60 + 5).isOpen, true);
  assert.equal(getOperatingStatus('market', 13 * 60 + 5).isOpen, true);
  assert.equal(getOperatingStatus('mall', 13 * 60 + 5).isOpen, true);
  assert.equal(getOperatingStatus('tekel', 13 * 60 + 5).isOpen, true);

  assert.equal(getOperatingStatus('official', 20 * 60).isOpen, false);
  assert.equal(getOperatingStatus('market', 23 * 60 + 15).isOpen, false);
  assert.equal(getOperatingStatus('mall', 23 * 60 + 15).isOpen, false);
  assert.equal(getOperatingStatus('tekel', 23 * 60 + 15).isOpen, true);
  assert.equal(getOperatingStatus('market', 13 * 60, 'night').isOpen, false);
  assert.equal(getOperatingStatus('tekel', 13 * 60, 'night').isOpen, true);

  const tekelShops = ANTALYA_SHOPS.filter((s) => getShopOperatingType(s) === 'tekel');
  assert.equal(tekelShops.length, 3);
  assert.equal(ANTALYA_MALLS.length, 3);
  assert.equal(HIGHWAY_EXITS.length, 3);
});

test('07 Oto Galeri Showroom bargaining, Akdeniz Sanayi Ekspertiz/Tint/Plate/Wash, and D400/D650 highway corridors', () => {
  const s0 = createInitialCompanyState();

  // Showroom & Sanayi sit cleanly off-road with >=18m clearance
  const srMinX = Math.min(...ROAD_X.map((rx) => Math.abs(AUTO_SHOWROOM.x - rx)));
  const srMinZ = Math.min(...ROAD_Z.map((rz) => Math.abs(AUTO_SHOWROOM.z - rz)));
  assert.ok(srMinX >= 18 && srMinZ >= 18, '07 Oto Galeri must sit off-road');

  const snMinX = Math.min(...ROAD_X.map((rx) => Math.abs(SANAYI_WORKSHOP.x - rx)));
  const snMinZ = Math.min(...ROAD_Z.map((rz) => Math.abs(SANAYI_WORKSHOP.z - rz)));
  assert.ok(snMinX >= 18 && snMinZ >= 18, 'Akdeniz Sanayi Workshop must sit off-road');

  // Bargain twice at 07 Oto Galeri on Transit Panelvan (11.500 TL -> 10% -> 15% discount)
  const neg1 = negotiateShowroomVehicle(s0, 'panelvan');
  assert.equal(neg1.ok, true);
  assert.equal(neg1.discountPct, 10);

  const neg2 = negotiateShowroomVehicle(neg1.nextState, 'panelvan');
  assert.equal(neg2.ok, true);
  assert.equal(neg2.discountPct, 15);
  const price = getEffectiveVehiclePrice(neg2.nextState, 'panelvan');
  assert.equal(price.finalPriceTL, Math.round(11500 * 0.85));

  const buyRes = buyOrSelectVehicle(neg2.nextState, 'panelvan');
  assert.equal(buyRes.ok, true);
  assert.equal(buyRes.paidTL, price.finalPriceTL);
  assert.equal(buyRes.nextState.money, 50000 - price.finalPriceTL);

  // Apply vehicle wear (damage + dirt), then repair and wash at Akdeniz Sanayi
  const worn = applyVehicleWear(buyRes.nextState, 22, 35, 'panelvan');
  assert.equal(worn.vehicleHealthByVehicle.panelvan, 78);
  assert.equal(worn.vehicleDirtByVehicle.panelvan, 35);
  assert.ok(getVehicleRepairCost(worn, 'panelvan') > 0);

  const repaired = repairVehicleAtSanayi(worn, 'panelvan');
  assert.equal(repaired.ok, true);
  assert.equal(repaired.nextState.vehicleHealthByVehicle.panelvan, 100);

  const washed = washVehicleAtSanayi(repaired.nextState, 'panelvan');
  assert.equal(washed.ok, true);
  assert.equal(washed.nextState.vehicleDirtByVehicle.panelvan, 0);

  // Apply window tint & custom plate at Akdeniz Sanayi
  const tinted = setVehicleCustomTint(washed.nextState, 'panelvan', 'limo');
  assert.equal(tinted.ok, true);
  assert.equal(tinted.nextState.customTintByVehicle.panelvan, 'limo');

  const plated = setVehicleCustomPlate(tinted.nextState, 'panelvan', '07 kdr 007');
  assert.equal(plated.ok, true);
  assert.equal(plated.normalizedPlate, '07 KDR 007');
  assert.equal(plated.nextState.customPlateByVehicle.panelvan, '07 KDR 007');

  // Verify 3 Highway Corridors (D400 Kemer Tunnels, D400 Serik-Manavgat, D650 Kepez-Burdur) & Rest Break
  assert.equal(HIGHWAY_CORRIDORS.length, 3);
  const westCor = getHighwayCorridorAt(-850, 220);
  assert.ok(westCor && westCor.id === 'west_kemer' && westCor.speedLimitKmh === 110);
  const eastCor = getHighwayCorridorAt(850, -110);
  assert.ok(eastCor && eastCor.id === 'east_serik');
  const northCor = getHighwayCorridorAt(0, -820);
  assert.ok(northCor && northCor.id === 'north_burdur');

  const tired = { ...plated.nextState, hunger: 35, thirst: 30, energy: 40 };
  const restRes = takeHighwayRestBreak(tired);
  assert.equal(restRes.ok, true);
  assert.ok(restRes.nextState.hunger > 80 && restRes.nextState.thirst > 80 && restRes.nextState.energy > 70);
});

test('Phase 2: AVM Food Court, TeknoAkdeniz Courier Gear, Akdeniz Ev Dekorasyon & Antalya Scenic Landmarks', () => {
  let state = { ...createInitialCompanyState(), hunger: 30, thirst: 25, energy: 40 };

  // 1. AVM Food Court meal restores hunger, thirst & energy
  assert.equal(MALL_FOOD_MENU.length, 4);
  const mealRes = buyMallFoodItem(state, 'antalya_piyaz');
  assert.equal(mealRes.ok, true);
  assert.ok(mealRes.nextState.hunger > 90 && mealRes.nextState.thirst > 50 && mealRes.nextState.energy > 50);
  state = mealRes.nextState;

  // 2. TeknoAkdeniz Courier Gear boosts delivery tip multiplier & fragility protection
  assert.equal(COURIER_GEAR_ITEMS.length, 3);
  const baseFragility = getVehicleStats(state).fragilityProtectPct;
  const gearRes = buyCourierGear(state, 'pro_thermal_bag');
  assert.equal(gearRes.ok, true);
  state = gearRes.nextState;
  assert.equal(getCourierGearTipMultiplier(state), 1.1);
  assert.equal(getCourierGearFragilityBonus(state), 15);
  assert.equal(getVehicleStats(state).fragilityProtectPct, Math.min(100, baseFragility + 15));

  // Duplicate purchase rejected
  assert.equal(buyCourierGear(state, 'pro_thermal_bag').ok, false);

  // 3. Akdeniz Ev & Dekorasyon upgrades boost sleep recovery & passive driver income
  assert.equal(HOME_UPGRADE_ITEMS.length, 3);
  const rentRes = rentApartment(state, ANTALYA_APARTMENTS[0].id);
  assert.equal(rentRes.ok, true);
  state = rentRes.nextState;

  const home1 = buyHomeUpgrade(state, 'ortho_bed_ac');
  const home2 = buyHomeUpgrade(home1.nextState, 'espresso_minibar');
  const home3 = buyHomeUpgrade(home2.nextState, 'smart_fiber_office');
  assert.equal(home1.ok && home2.ok && home3.ok, true);
  state = home3.nextState;
  assert.equal(getHomePassiveMultiplier(state), 1.25);

  const hungryBeforeSleep = { ...state, hunger: 18, thirst: 15, energy: 22 };
  const sleepRes = sleepInApartment(hungryBeforeSleep);
  assert.equal(sleepRes.ok, true);
  assert.ok(sleepRes.fleetBonusTL >= 350, 'Ortho bed grants +350 TL morning bonus');
  assert.equal(sleepRes.nextState.hunger, 100, 'Espresso & minibar refills morning hunger to 100%');
  assert.equal(sleepRes.nextState.thirst, 100, 'Espresso & minibar refills morning thirst to 100%');

  // 4. AVM Shift work grants cash and XP
  const shiftRes = workMallShift(sleepRes.nextState, 'mall_markantalya');
  assert.equal(shiftRes.payTL, 480);
  assert.equal(shiftRes.nextState.money, sleepRes.nextState.money + 480);

  // 5. Scenic Landmarks exist and sit safely off main road centerlines
  assert.equal(SCENIC_LANDMARKS.length, 3);
  for (const lm of SCENIC_LANDMARKS) {
    const minDx = Math.min(...ROAD_X.map((rx) => Math.abs(lm.x - rx)));
    const minDz = Math.min(...ROAD_Z.map((rz) => Math.abs(lm.z - rz)));
    assert.ok(minDx >= 18 && minDz >= 18, `Landmark ${lm.id} must not block road intersections`);
  }
});

test('Phase 3: Outer Antalya District Terminals, Live D400/D650 Highway Contracts, Rest Stop Specialties & Intercity Fleet Routes', () => {
  let state = { ...createInitialCompanyState(), hunger: 20, thirst: 20, energy: 30, currentFuelL: 15 };

  // 1. 3 Outer Antalya District Hubs exist and route cleanly along D400 West, D400 East, and D650 North
  assert.equal(OUTER_DISTRICT_HUBS.length, 3);
  for (const hub of OUTER_DISTRICT_HUBS) {
    const path = findRoadPath({ x: 0, z: 0 }, { x: hub.x, z: hub.z });
    assert.ok(path.length >= 3, `Highway path to ${hub.id} should connect from city center`);
    const last = path[path.length - 1];
    assert.equal(last.x, hub.x);
    assert.equal(last.z, hub.z);
  }

  // 2. Start & complete a Regional Highway Contract with Commercial Van bonus (+20%)
  assert.equal(REGIONAL_HIGHWAY_CONTRACTS.length, 6);
  const startRes = startRegionalHighwayContract(state, 'reg_kumluca_sera');
  assert.equal(startRes.ok, true);
  state = startRes.nextState;
  assert.equal(getActiveRegionalContract(state)?.id, 'reg_kumluca_sera');

  // Switch to Panelvan for +20% commercial van bonus
  state = { ...state, activeVehicleId: 'panelvan', ownedVehicles: ['sahin', 'panelvan'] };
  const moneyBefore = state.money;
  const completeRes = completeRegionalHighwayContract(state, 'hub_kemer_kumluca');
  assert.equal(completeRes.ok, true);
  assert.equal(completeRes.payoutTL, Math.round(2150 * 1.2));
  assert.ok(completeRes.commercialVanBonusTL > 0);
  state = completeRes.nextState;
  assert.equal(state.money, moneyBefore + completeRes.payoutTL);
  assert.equal(state.activeRegionalContractId, null);
  assert.equal(state.completedRegionalContracts, 1);

  // 3. Highway Rest Stop Specialties restore hunger, thirst & energy
  assert.equal(HIGHWAY_REST_SPECIALTIES.length, 6);
  const specRes = buyHighwayRestSpecialty(state, 'korkuteli_sis_yanik_dondurma');
  assert.equal(specRes.ok, true);
  assert.ok(specRes.nextState.hunger === 100 && specRes.nextState.thirst >= 75 && specRes.nextState.energy >= 80);
  state = specRes.nextState;

  // 4. Discounted Highway Terminal Fuel Station refills tank at 27 TL/L
  const refuelRes = refuelAtHighwayTerminal({ ...state, activeVehicleId: 'sahin', currentFuelL: 15 });
  assert.equal(refuelRes.ok, true);
  assert.equal(refuelRes.addedLiters, 30);
  assert.equal(refuelRes.costTL, 30 * 27);
  state = refuelRes.nextState;

  // 5. Intercity Fleet Routes unlock permanently and boost getPassiveIncomePerMinute
  assert.equal(INTERCITY_FLEET_ROUTES.length, 4);
  const passiveBefore = getPassiveIncomePerMinute(state);
  const routeRes = unlockIntercityFleetRoute(state, 'route_burdur_isparta');
  assert.equal(routeRes.ok, true);
  assert.equal(routeRes.passiveGainTL, 220);
  state = routeRes.nextState;
  assert.equal(getIntercityRoutePassiveBonusTL(state), 220);
  assert.equal(getPassiveIncomePerMinute(state), passiveBefore + 220);

  // Duplicate unlock rejected
  assert.equal(unlockIntercityFleetRoute(state, 'route_burdur_isparta').ok, false);
});

test('Step 1 Overhaul: Multi-tier Auto Galleries, 3 Sanayi Complexes & 6 Specialist Shops, Doğu Garajı, Residential Sites, Driveway & U-Turn GPS, Sidewalk Pedestrians & Tree-Lamp Separation', () => {
  // 1. 3 Tiered Auto Galleries & facing orientation fix
  assert.equal(ANTALYA_AUTO_GALLERIES.length, 3);
  const midShowroom = ANTALYA_AUTO_GALLERIES[0];
  assert.equal(midShowroom.facingRotY, Math.PI, '07 Akdeniz Oto Galeri must face the avenue (Math.PI)');

  const baseState = { ...createInitialCompanyState(), money: 1_500_000 };
  const esnafPricing = getGalleryVehiclePricing(baseState, 'doblo', 'gallery_esnaf_kepez');
  const midPricing = getGalleryVehiclePricing(baseState, 'doblo', 'showroom_07');
  const vipPricing = getGalleryVehiclePricing(baseState, 'doblo', 'gallery_vip_lara');
  assert.ok(esnafPricing.finalPriceTL < midPricing.finalPriceTL, 'Small Esnaf gallery is cheaper than Mid gallery');
  assert.ok(vipPricing.finalPriceTL > midPricing.finalPriceTL, 'VIP gallery costs more for pre-tuned package');
  assert.equal(vipPricing.includesFreeLevel1Tune, true);

  // Small Esnaf bargains up to 22%
  let sBargain = baseState;
  for (let i = 0; i < 4; i++) {
    const neg = negotiateGalleryVehicle(sBargain, 'doblo', 'gallery_esnaf_kepez');
    sBargain = neg.nextState;
  }
  assert.equal(sBargain.negotiatedVehicleDiscounts.doblo, 22);

  // Buying at VIP Plaza grants free Level 1 engine & suspension upgrades
  const vipBuy = buyOrSelectVehicleAtGallery(baseState, 'doblo', 'gallery_vip_lara');
  assert.equal(vipBuy.ok, true);
  assert.equal(vipBuy.freeTuneApplied, true);
  assert.ok((vipBuy.nextState.upgradesByVehicle.doblo?.engine ?? 0) >= 1);
  assert.ok((vipBuy.nextState.upgradesByVehicle.doblo?.suspension ?? 0) >= 1);

  // 2. 3 Multi-Shop Sanayi Complexes & 6 Specialist Shops
  assert.equal(ANTALYA_SANAYI_COMPLEXES.length, 3);
  assert.equal(SANAYI_SPECIALIST_SHOPS.length, 6);
  let sanayiState = {
    ...baseState,
    vehicleHealthByVehicle: { ...baseState.vehicleHealthByVehicle, sahin: 62 },
    vehicleDirtByVehicle: { ...baseState.vehicleDirtByVehicle, sahin: 85 },
  };
  const ecuRes = performSanayiShopService(sanayiState, 'oto_elektrik');
  assert.equal(ecuRes.ok, true);
  assert.equal(ecuRes.nextState.vehicleHealthByVehicle.sahin, 100);
  assert.ok((ecuRes.nextState.upgradesByVehicle.sahin?.engine ?? 0) >= 1);

  const washRes = performSanayiShopService(ecuRes.nextState, 'oto_yikama');
  assert.equal(washRes.ok, true);
  assert.equal(washRes.nextState.vehicleDirtByVehicle.sahin, 0);

  // 3. Doğu Garajı complex & 8 Walled Residential Sites
  assert.equal(DOGU_GARAJI_COMPLEX.id, 'poi_dogu_garaji');
  assert.equal(ANTALYA_RESIDENTIAL_SITES.length, 8);

  // 4. Smart U-turn GPS when heading points opposite to route vector
  const route = [
    { x: 0, z: 0 },
    { x: 0, z: -110 },
  ];
  const uturnGuide = computeTurnGuidance(
    { x: 0, z: 0 },
    0, // Facing +Z while route goes toward -Z (opposite!)
    route
  );
  assert.equal(uturnGuide.direction, 'uturn', 'Opposite heading must trigger U-turn instruction');
  assert.ok(uturnGuide.label.toLowerCase().includes('u dönüşü'));

  // 5. Off-road driveway entry point routing for Sanayi / Sites / Galleries
  const offRoadSanayi = { x: 165, z: -265 };
  const driveway = getNearestRoadDrivewayPoint(offRoadSanayi);
  assert.ok(driveway !== null, 'Off-road target resolves a road-connected driveway entry');
  const sanayiPath = findRoadPath({ x: 0, z: 0 }, offRoadSanayi);
  assert.ok(sanayiPath.length >= 3);
  const lastPt = sanayiPath[sanayiPath.length - 1];
  assert.equal(lastPt.x, offRoadSanayi.x);
  assert.equal(lastPt.z, offRoadSanayi.z);

  // 6. 60 Strict Sidewalk Pedestrians — ZERO on roads or crossing roads
  assert.equal(CITY_SIDEWALK_PEDESTRIAN_SPECS.length, 60);
  for (const spec of CITY_SIDEWALK_PEDESTRIAN_SPECS) {
    const roadsForFixed = spec.axis === 'x' ? ROAD_Z : ROAD_X;
    const minFixedDist = Math.min(...roadsForFixed.map((r) => Math.abs(spec.fixed - r)));
    assert.ok(
      minFixedDist >= 9.5,
      `Sidewalk ped (${spec.axis}=${spec.fixed}) must be >= 9.5m away from road centerlines (got ${minFixedDist.toFixed(2)}m)`
    );
    const roadsForRange = spec.axis === 'x' ? ROAD_X : ROAD_Z;
    for (const r of roadsForRange) {
      assert.ok(
        spec.max < r || spec.min > r,
        `Sidewalk ped [${spec.min}..${spec.max}] along ${spec.axis} must stay inside one block without crossing road ${r}`
      );
    }
  }

  // 7. Streetlamp / Palm overlap filter rejects intersecting lamps
  const palms = [{ x: 10, z: 10 }, { x: 100, z: 100 }];
  const lamps = [
    { x: 11.5, z: 11.5, id: 'too_close' },
    { x: 25, z: 25, id: 'clean' },
  ];
  const filtered = filterNonOverlappingLamps(lamps, palms, 4.8);
  assert.deepEqual(filtered.map((l) => l.id), ['clean']);
});




