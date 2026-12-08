import * as THREE from 'three';
import type { ProceduralVehicleRig, CourierCharacterRig } from '../vehicleBuilder';

export const PHONE_CAMERA_EVENT = 'antalya:phone-camera';
export type PhoneFacing = 'front' | 'back';
export interface PhoneCameraRequest { canvas: HTMLCanvasElement; facing: PhoneFacing }

/** Renders the game's scene into the phone's display; never accesses a physical camera. */
export class PhoneCameraFeed {
  private target = new THREE.WebGLRenderTarget(320, 180, { depthBuffer: true });
  private camera = new THREE.PerspectiveCamera(65, 320 / 180, 0.1, 400);
  private pixels = new Uint8Array(320 * 180 * 4);
  private frame = new ImageData(320, 180);
  private lastFrame = -Infinity;
  private start = new THREE.Vector3();
  private end = new THREE.Vector3();

  constructor() { this.target.texture.colorSpace = THREE.SRGBColorSpace; }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, request: PhoneCameraRequest, vehicle: ProceduralVehicleRig, courier: CourierCharacterRig, onFoot: boolean, now: number, software: boolean): void {
    if (now - this.lastFrame < (software ? 500 : 100)) return;
    this.lastFrame = now;
    const context = request.canvas.getContext('2d');
    if (!context) return;
    const body = onFoot ? courier.group : vehicle.group;
    body.updateWorldMatrix(true, false);
    // Local -Z is the player's forward direction. Selfie camera faces back toward them.
    if (onFoot) {
      this.start.set(0, 1.55, request.facing === 'front' ? -2.6 : -0.3);
      this.end.set(0, 1.45, request.facing === 'front' ? 0 : -20);
    } else {
      this.start.set(-0.4, 1.65, request.facing === 'front' ? -4.4 : -2.8);
      this.end.set(-0.4, 1.25, request.facing === 'front' ? 0 : -22);
    }
    this.start.applyMatrix4(body.matrixWorld); this.end.applyMatrix4(body.matrixWorld);
    this.camera.position.copy(this.start); this.camera.lookAt(this.end); this.camera.updateMatrixWorld();
    const oldTarget = renderer.getRenderTarget();
    const oldCourier = courier.group.visible;
    const oldCabin = vehicle.exteriorCabinGroup.visible;
    const oldCockpit = vehicle.cockpit.group.visible;
    const oldRider = vehicle.riderGroup?.visible;
    try {
      if (onFoot) courier.group.visible = request.facing === 'front';
      else {
        vehicle.cockpit.group.visible = false;
        vehicle.exteriorCabinGroup.visible = true;
        if (vehicle.riderGroup) vehicle.riderGroup.visible = request.facing === 'front';
      }
      renderer.setRenderTarget(this.target);
      renderer.render(scene, this.camera);
      renderer.readRenderTargetPixels(this.target, 0, 0, 320, 180, this.pixels);
      const row = 320 * 4;
      for (let y = 0; y < 180; y++) this.frame.data.set(this.pixels.subarray((179 - y) * row, (180 - y) * row), y * row);
      context.putImageData(this.frame, 0, 0);
    } finally {
      courier.group.visible = oldCourier;
      vehicle.exteriorCabinGroup.visible = oldCabin;
      vehicle.cockpit.group.visible = oldCockpit;
      if (vehicle.riderGroup && oldRider !== undefined) vehicle.riderGroup.visible = oldRider;
      renderer.setRenderTarget(oldTarget);
    }
  }
  dispose(): void { this.target.dispose(); }
}
