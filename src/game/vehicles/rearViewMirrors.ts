import * as THREE from 'three';

/** Three small live cameras, refreshed round-robin to bound the cost of mirrors. */
export class RearViewMirrors {
  private targets = [0, 1, 2].map(() => {
    const target = new THREE.WebGLRenderTarget(256, 128, { depthBuffer: true });
    target.texture.colorSpace = THREE.SRGBColorSpace;
    target.texture.wrapS = THREE.RepeatWrapping;
    target.texture.repeat.x = -1;
    return target;
  });
  private materials = this.targets.map(target => new THREE.MeshBasicMaterial({ map: target.texture, toneMapped: false }));
  private camera = new THREE.PerspectiveCamera(72, 2, 0.1, 400);
  private index = 0;
  private lastFrame = -Infinity;
  private origin = new THREE.Vector3();
  private look = new THREE.Vector3();

  attach(cockpit: THREE.Object3D): void {
    cockpit.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const index = object.name === 'live-mirror-left' ? 0 : object.name === 'live-mirror-center' ? 1 : object.name === 'live-mirror-right' ? 2 : -1;
      if (index >= 0) object.material = this.materials[index];
    });
  }

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, vehicle: THREE.Object3D, now: number, software: boolean): void {
    if (now - this.lastFrame < (software ? 450 : 90)) return;
    this.lastFrame = now;
    const i = this.index; this.index = (i + 1) % 3;
    const side = i - 1;
    vehicle.updateWorldMatrix(true, false);
    this.origin.set(side * 0.85, 1.45, -0.2).applyMatrix4(vehicle.matrixWorld);
    this.look.set(side * 2.8, 1.25, 20).applyMatrix4(vehicle.matrixWorld);
    this.camera.position.copy(this.origin);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    const oldTarget = renderer.getRenderTarget();
    const wasVisible = vehicle.visible;
    try {
      vehicle.visible = false;
      renderer.setRenderTarget(this.targets[i]);
      renderer.render(scene, this.camera);
    } finally {
      vehicle.visible = wasVisible;
      renderer.setRenderTarget(oldTarget);
    }
  }
  dispose(): void {
    this.targets.forEach(target => target.dispose());
    this.materials.forEach(material => material.dispose());
  }
}
