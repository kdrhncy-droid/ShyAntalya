import React, { useEffect, useRef, useState } from 'react';
import { PHONE_CAMERA_EVENT, type PhoneCameraRequest, type PhoneFacing } from '../../game/phone/camera';

export function CameraPanel({ onShare }: { onShare: (image: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [facing, setFacing] = useState<PhoneFacing>('back');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!canvas.current) return;
    canvas.current.getContext('2d')?.clearRect(0, 0, 320, 180);
    const request: PhoneCameraRequest = { canvas: canvas.current, facing };
    window.dispatchEvent(new CustomEvent(PHONE_CAMERA_EVENT, { detail: request }));
    return () => { window.dispatchEvent(new CustomEvent(PHONE_CAMERA_EVENT, { detail: null })); };
  }, [facing]);
  const currentImage = () => {
    const element = canvas.current;
    if (!element || !element.getContext('2d')?.getImageData(160, 90, 1, 1).data[3]) {
      setError('Kamera görüntüsü hazırlanıyor; lütfen tekrar dene.');
      return null;
    }
    setError('');
    return element.toDataURL('image/png');
  };
  const savePhoto = () => {
    const image = currentImage();
    if (!image) return;
    const link = document.createElement('a');
    link.download = `antalya-fotograf-${Date.now()}.png`;
    link.href = image; link.click();
  };
  return <div className="space-y-3" data-testid="phone-camera-panel">
    <p className="text-xs text-slate-300">Oyun dünyasından canlı görüntü · {facing === 'front' ? 'Ön kamera' : 'Arka kamera'}</p>
    <canvas ref={canvas} width={320} height={180} data-testid="phone-camera-view" aria-label="Canlı oyun kamerası" className="w-full aspect-video rounded-xl bg-slate-950" />
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => setFacing(v => v === 'front' ? 'back' : 'front')} className="rounded-xl bg-slate-700 p-3 text-xs font-bold text-white">Kamerayı Çevir</button>
      <button type="button" onClick={savePhoto} className="rounded-xl bg-amber-400 p-3 text-xs font-bold text-slate-950">Fotoğraf Çek</button>
    </div>
    {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    <button type="button" onClick={() => { const image = currentImage(); if (image) onShare(image); }} className="w-full rounded-xl bg-fuchsia-700 p-3 text-xs font-bold text-white">Akışta Paylaş</button>
    <p className="text-xs text-slate-400">Fotoğraf cihazına indirilir; gerçek cihaz kamerası kullanılmaz.</p>
  </div>;
}
