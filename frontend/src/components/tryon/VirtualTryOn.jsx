import { useEffect, useRef, useState } from 'react';
import { Camera, X, RotateCcw, Download, Check } from 'lucide-react';
import { localProducts } from '../../data/products';

const necklacePreview = '/products/product-017/navratna-style-necklace-set-main.webp';
const earringsPreview = '/products/product-002/royal-blue-pearl-jhumka-earrings-main.webp';
const necklaceOverlay = '/tryon/necklace-transparent.png';
const earringLeftOverlay = '/tryon/earring-left.png';
const earringRightOverlay = '/tryon/earring-right.png';

const FACE_MESH_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js';
const FACE_MESH_ASSET_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') resolve();
      else {
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', reject, { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function lerp(a, b, amount = 0.28) {
  return a + (b - a) * amount;
}

function smoothPlacement(previous, next) {
  if (!previous) return next;
  const smoothed = {};
  Object.keys(next).forEach((key) => {
    smoothed[key] = typeof next[key] === 'number' ? lerp(previous[key] ?? next[key], next[key]) : next[key];
  });
  return smoothed;
}

function getCoverPoint(video, stage, landmark, mirrored) {
  const sourceW = video.videoWidth || 1280;
  const sourceH = video.videoHeight || 720;
  const stageW = stage.clientWidth || 1;
  const stageH = stage.clientHeight || 1;
  const scale = Math.max(stageW / sourceW, stageH / sourceH);
  const renderedW = sourceW * scale;
  const renderedH = sourceH * scale;
  const cropX = (renderedW - stageW) / 2;
  const cropY = (renderedH - stageH) / 2;
  const sourceX = (mirrored ? 1 - landmark.x : landmark.x) * sourceW;
  return {
    x: sourceX * scale - cropX,
    y: landmark.y * sourceH * scale - cropY,
  };
}

function getTryOnType(product) {
  const category = String(product?.category || product?.subcategory || '').toLowerCase();
  if (category === 'earrings' || category === 'jhumkas') return 'Earrings';
  return 'Necklace';
}

function getProductImage(product) {
  return product?.images?.[0]?.full || product?.image || '';
}

function makeWhiteTransparent(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(src);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = frame.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const max = Math.max(r, g, b), min = Math.min(r, g, b);
          if (min > 242 && max - min < 14) data[i + 3] = 0;
          else if (min > 226 && max - min < 18) data[i + 3] = Math.min(data[i + 3], Math.max(0, (245 - min) * 14));
        }
        ctx.putImageData(frame, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        console.warn('Try-on background cleanup skipped:', error);
        resolve(src);
      }
    };
    image.onerror = () => resolve(src);
    image.src = src;
  });
}

export default function VirtualTryOn() {
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceMeshRef = useRef(null);
  const rafRef = useRef(null);
  const processingRef = useRef(false);
  const placementRef = useRef(null);
  const facingModeRef = useRef('user');

  const [open, setOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [trackingReady, setTrackingReady] = useState(false);
  const [faceFound, setFaceFound] = useState(false);
  const [selectedType, setSelectedType] = useState('Earrings');
  const [facingMode, setFacingMode] = useState('user');
  const [placement, setPlacement] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState('demo-2');
  const [overlayImage, setOverlayImage] = useState(earringsPreview);

  const jewellery = localProducts.map((product) => ({
    id: product._id || product.slug,
    name: product.name,
    type: getTryOnType(product),
    image: getProductImage(product),
  })).filter((item) => item.image);

  const productsForType = jewellery.filter((item) => item.type === selectedType);
  const selectedJewellery = jewellery.find((item) => item.id === selectedProductId && item.type === selectedType)
    || productsForType[0]
    || jewellery[0];

  useEffect(() => {
    if (selectedJewellery && selectedJewellery.id !== selectedProductId) {
      setSelectedProductId(selectedJewellery.id);
    }
  }, [selectedType, selectedJewellery?.id]);

  useEffect(() => {
    let active = true;
    makeWhiteTransparent(selectedJewellery?.image).then((cleaned) => {
      if (active) setOverlayImage(cleaned || selectedJewellery?.image || '');
    });
    return () => { active = false; };
  }, [selectedJewellery?.image]);

  const stopTracking = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    processingRef.current = false;
    setFaceFound(false);
    setPlacement(null);
    placementRef.current = null;
  };

  const stopCamera = () => {
    stopTracking();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  };

  const ensureFaceMesh = async () => {
    if (faceMeshRef.current) return faceMeshRef.current;
    await loadScript(FACE_MESH_URL);
    if (!window.FaceMesh) throw new Error('Face tracking library could not load.');

    const faceMesh = new window.FaceMesh({
      locateFile: (file) => `${FACE_MESH_ASSET_BASE}${file}`,
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });

    faceMesh.onResults((results) => {
      const landmarks = results.multiFaceLandmarks?.[0];
      const video = videoRef.current;
      const stage = stageRef.current;
      if (!landmarks || !video || !stage) {
        setFaceFound(false);
        return;
      }

      const mirrored = facingModeRef.current === 'user';
      const leftSide = getCoverPoint(video, stage, landmarks[234], mirrored);
      const rightSide = getCoverPoint(video, stage, landmarks[454], mirrored);
      const chin = getCoverPoint(video, stage, landmarks[152], mirrored);
      const leftEye = getCoverPoint(video, stage, landmarks[33], mirrored);
      const rightEye = getCoverPoint(video, stage, landmarks[263], mirrored);

      const sideA = leftSide.x < rightSide.x ? leftSide : rightSide;
      const sideB = leftSide.x < rightSide.x ? rightSide : leftSide;
      const faceWidth = Math.max(80, Math.abs(sideB.x - sideA.x));
      const centerX = (sideA.x + sideB.x) / 2;
      const eyeAngle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180 / Math.PI;

      const next = {
        leftEarX: sideA.x - faceWidth * 0.105,
        rightEarX: sideB.x + faceWidth * 0.105,
        earY: ((sideA.y + sideB.y) / 2) + faceWidth * 0.05,
        earringWidth: faceWidth * 0.29,
        earringPairX: centerX,
        earringPairWidth: faceWidth * 1.55,
        necklaceX: centerX,
        necklaceY: chin.y + faceWidth * 0.035,
        necklaceWidth: faceWidth * 1.32,
        angle: eyeAngle,
      };

      const smoothed = smoothPlacement(placementRef.current, next);
      placementRef.current = smoothed;
      setPlacement(smoothed);
      setFaceFound(true);
    });

    faceMeshRef.current = faceMesh;
    setTrackingReady(true);
    return faceMesh;
  };

  const startTrackingLoop = async () => {
    const faceMesh = await ensureFaceMesh();

    const tick = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !streamRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (!processingRef.current) {
        processingRef.current = true;
        try {
          await faceMesh.send({ image: video });
        } catch (error) {
          console.warn('Face tracking frame skipped:', error);
        } finally {
          processingRef.current = false;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const startCamera = async (mode = facingMode) => {
    try {
      facingModeRef.current = mode;
      stopCamera();
      setCameraError('');
      setTrackingReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
        await startTrackingLoop();
      }
    } catch (error) {
      console.error('Camera/try-on error:', error);
      setCameraError(error?.message || 'Camera access could not be started. Please allow camera permission.');
    }
  };

  const openTryOn = () => setOpen(true);
  const closeTryOn = () => {
    stopCamera();
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const timeout = setTimeout(() => startCamera(), 100);
    return () => {
      clearTimeout(timeout);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const switchCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    facingModeRef.current = nextMode;
    setFacingMode(nextMode);
    await startCamera(nextMode);
  };

  const drawImage = (ctx, src, x, y, width, angle = 0, center = true) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const ratio = image.naturalHeight / image.naturalWidth;
      const height = width * ratio;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * Math.PI / 180);
      ctx.drawImage(image, center ? -width / 2 : 0, 0, width, height);
      ctx.restore();
      resolve();
    };
    image.onerror = resolve;
    image.src = src;
  });

  const takeScreenshot = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const p = placementRef.current;
    if (!video || !canvas || !stage || !cameraReady) return;

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sourceW = video.videoWidth || 1280;
    const sourceH = video.videoHeight || 720;
    const scale = Math.max(width / sourceW, height / sourceH);
    const drawW = sourceW * scale;
    const drawH = sourceH * scale;
    const dx = (width - drawW) / 2;
    const dy = (height - drawH) / 2;

    ctx.save();
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, -dx - drawW, dy, drawW, drawH);
    } else {
      ctx.drawImage(video, dx, dy, drawW, drawH);
    }
    ctx.restore();

    if (p && faceFound) {
      if (selectedType === 'Earrings') {
        await drawImage(ctx, overlayImage || earringLeftOverlay, p.earringPairX, p.earY - p.earringWidth * 0.08, p.earringPairWidth, p.angle);
      } else {
        await drawImage(ctx, overlayImage || necklaceOverlay, p.necklaceX, p.necklaceY, p.necklaceWidth, p.angle);
      }
    }

    const link = document.createElement('a');
    link.download = 'zewelra-virtual-tryon.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const earringStyle = (side) => {
    if (!placement) return { opacity: 0 };
    const x = side === 'left' ? placement.leftEarX : placement.rightEarX;
    return {
      left: `${x}px`,
      top: `${placement.earY}px`,
      width: `${placement.earringWidth}px`,
      opacity: faceFound ? 1 : 0,
      transform: `translateX(-50%) rotate(${placement.angle}deg)`,
    };
  };

  const earringPairStyle = placement ? {
    left: `${placement.earringPairX}px`,
    top: `${placement.earY - placement.earringWidth * 0.08}px`,
    width: `${placement.earringPairWidth}px`,
    opacity: faceFound ? 1 : 0,
    transform: `translateX(-50%) rotate(${placement.angle}deg)`,
  } : { opacity: 0 };

  const necklaceStyle = placement ? {
    left: `${placement.necklaceX}px`,
    top: `${placement.necklaceY}px`,
    width: `${placement.necklaceWidth}px`,
    opacity: faceFound ? 1 : 0,
    transform: `translateX(-50%) rotate(${placement.angle}deg)`,
  } : { opacity: 0 };

  return (
    <>
      <section className="z-live-tryon-section">
        <div className="z-live-tryon-intro">
          <span className="z-label">LIVE VIRTUAL TRY-ON</span>
          <h2>Your Mirror.<br />Our Jewellery.</h2>
          <p>Try jewellery live with automatic face tracking — the piece moves and scales with you.</p>
          <ul>
            <li><Check size={14} /> Automatic face tracking</li>
            <li><Check size={14} /> Real-time earrings placement</li>
            <li><Check size={14} /> Real-time necklace placement</li>
            <li><Check size={14} /> Save your look</li>
          </ul>
          <button type="button" className="z-live-try-btn" onClick={openTryOn}>
            TRY LIVE NOW <Camera size={16} />
          </button>
        </div>

        <button type="button" className="z-tryon-demo-phone" onClick={openTryOn}>
          <div className="z-phone-camera-dot" />
          <div className="z-phone-preview">
            <span><Camera size={36} /></span>
            <strong>Live Try-On</strong>
            <small>Tap to activate camera</small>
          </div>
          <div className="z-phone-shutter" />
        </button>

        <div className="z-live-how">
          <h3>HOW IT WORKS</h3>
          <div className="z-live-how-steps">
            <div><b>1</b><span><strong>Allow Camera</strong><small>Give camera access</small></span></div>
            <div><b>2</b><span><strong>Choose Jewellery</strong><small>Pick earrings or necklace</small></span></div>
            <div><b>3</b><span><strong>Move Naturally</strong><small>Jewellery follows your face</small></span></div>
          </div>
          <h4>POPULAR TO TRY</h4>
          <div className="z-live-products">
            {jewellery.slice(0, 2).map((item) => (
              <button type="button" key={item.id} onClick={() => { setSelectedType(item.type); setSelectedProductId(item.id); openTryOn(); }}>
                <img src={item.image} alt={item.name} />
                <span>{item.type}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {open && (
        <div className="z-virtual-overlay">
          <div className="z-virtual-studio">
            <div className="z-virtual-header">
              <div><span>ZEWELRA</span><strong>Smart Virtual Jewellery Mirror</strong></div>
              <button type="button" onClick={closeTryOn}><X size={23} /></button>
            </div>

            <div className="z-virtual-main">
              <div className="z-camera-stage" ref={stageRef}>
                {cameraError && (
                  <div className="z-camera-error">
                    <Camera size={38} /><strong>Camera / Tracking Required</strong><p>{cameraError}</p>
                    <button type="button" onClick={() => startCamera()}>Enable Camera</button>
                  </div>
                )}

                <video ref={videoRef} className={facingMode === 'user' ? 'z-camera-video z-mirror' : 'z-camera-video'} playsInline muted />

                {cameraReady && selectedType === 'Earrings' && (
                  <img src={overlayImage || earringLeftOverlay} alt={`${selectedJewellery.name} virtual try on`} className="z-face-jewel" style={earringPairStyle} />
                )}

                {cameraReady && selectedType === 'Necklace' && (
                  <img src={overlayImage || necklaceOverlay} alt={`${selectedJewellery.name} virtual try on`} className="z-face-jewel z-necklace-overlay" style={necklaceStyle} />
                )}

                {!cameraReady && !cameraError && (
                  <div className="z-camera-loading"><Camera size={34} /><span>Starting camera...</span></div>
                )}

                {cameraReady && !faceFound && !cameraError && (
                  <div className="z-face-guide"><div className="z-face-guide-oval" /><span>{trackingReady ? 'Center your face inside the guide' : 'Loading face tracking...'}</span></div>
                )}

                {cameraReady && faceFound && (
                  <div className="z-tracking-badge"><span /> Face tracking active</div>
                )}

                {cameraReady && (
                  <div className="z-camera-controls">
                    <button type="button" onClick={switchCamera} title="Switch camera"><RotateCcw size={19} /></button>
                    <button type="button" className="z-capture-button" onClick={takeScreenshot} title="Capture"><Camera size={23} /></button>
                    <button type="button" onClick={takeScreenshot} title="Save look"><Download size={19} /></button>
                  </div>
                )}
              </div>

              <aside className="z-virtual-panel">
                <span className="z-label">VIRTUAL COLLECTION</span>
                <h3>Choose Your Jewellery</h3>
                <p>The jewellery now follows your face instead of sitting as a fixed image on the camera.</p>

                <div className="z-virtual-tabs">
                  {['Earrings', 'Necklace'].map((type) => (
                    <button type="button" key={type} className={selectedType === type ? 'active' : ''} onClick={() => setSelectedType(type)}>{type}</button>
                  ))}
                </div>

                <select
                  className="z-product-picker"
                  value={selectedJewellery?.id || ''}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  aria-label={`Choose ${selectedType}`}
                >
                  {productsForType.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>

                <div className="z-selected-jewel">
                  <img src={selectedJewellery.image} alt={selectedJewellery.name} />
                  <div><small>CURRENT LOOK</small><strong>{selectedJewellery.name}</strong></div>
                </div>

                <div className="z-virtual-tip">
                  <strong>✦ Best Experience</strong>
                  <p>Keep your full face and shoulders visible, use good front lighting and stay roughly 50–70 cm from the camera.</p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <style>{`
        .z-live-tryon-section{display:grid;grid-template-columns:190px 145px 1fr;gap:14px;padding:18px;background:#fbf8f5;border-radius:10px}.z-live-tryon-intro{padding:8px}.z-live-tryon-intro h2{margin:6px 0 10px;font:500 29px/1.05 var(--z-serif)}.z-live-tryon-intro p{color:#675d54;font-size:10px;line-height:1.65}.z-live-tryon-intro ul{list-style:none;padding:0;margin:14px 0}.z-live-tryon-intro li{display:flex;align-items:center;gap:6px;margin:6px 0;font-size:8px}.z-live-try-btn{display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border:1px solid #cf8428;border-radius:5px;background:linear-gradient(90deg,#e7a33b,#f0bb5b);color:#201306;font-size:10px;font-weight:700;cursor:pointer}.z-tryon-demo-phone{width:126px;height:245px;margin:auto;padding:0;position:relative;overflow:hidden;border:5px solid #17100b;border-radius:22px;background:linear-gradient(160deg,#3a2416,#110b07);cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.24)}.z-phone-preview{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#e5a342}.z-phone-preview strong{color:white;font-size:12px}.z-phone-preview small{color:#c8bbb0;font-size:8px}.z-phone-camera-dot{position:absolute;top:7px;left:50%;width:28px;height:6px;transform:translateX(-50%);border-radius:10px;background:#050403;z-index:3}.z-phone-shutter{position:absolute;bottom:9px;left:50%;width:29px;height:29px;transform:translateX(-50%);border:3px solid white;border-radius:50%}.z-live-how{padding:10px;border-radius:7px;background:white}.z-live-how h3{margin:0 0 12px;font:600 14px var(--z-serif)}.z-live-how-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.z-live-how-steps>div{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid #ebdaca;border-radius:5px}.z-live-how-steps b{width:26px;height:26px;display:grid;place-items:center;flex-shrink:0;border:1px solid #d88732;border-radius:5px;color:#bd6818;font-size:9px}.z-live-how-steps span{display:flex;flex-direction:column}.z-live-how-steps strong{font-size:7px}.z-live-how-steps small{margin-top:2px;color:#81766d;font-size:6px}.z-live-how h4{margin:15px 0 9px;font:600 12px var(--z-serif)}.z-live-products{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:650px}.z-live-products button{padding:8px;border:1px solid #eadbca;border-radius:6px;background:#fffaf4;cursor:pointer;overflow:hidden}.z-live-products img{display:block;width:100%;height:180px;object-fit:contain;object-position:center;border-radius:4px;background:#fff}.z-live-products span{display:block;margin-top:6px;font-size:8px;color:#35291f}
        .z-virtual-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,3,2,.87);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}.z-virtual-studio{width:min(1100px,96vw);height:min(720px,92vh);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(225,166,76,.45);border-radius:18px;background:#130d08;box-shadow:0 30px 100px rgba(0,0,0,.7)}.z-virtual-header{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 22px;border-bottom:1px solid rgba(255,255,255,.08)}.z-virtual-header>div{display:flex;flex-direction:column}.z-virtual-header span{color:#e0a14f;font-size:12px;font-weight:700;letter-spacing:.17em}.z-virtual-header strong{margin-top:3px;color:white;font-size:11px;font-weight:400}.z-virtual-header button{width:38px;height:38px;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:white;cursor:pointer}.z-virtual-main{min-height:0;flex:1;display:grid;grid-template-columns:minmax(0,1fr) 310px}.z-camera-stage{min-width:0;position:relative;overflow:hidden;background:#080604}.z-camera-video{width:100%;height:100%;object-fit:cover}.z-camera-video.z-mirror{transform:scaleX(-1)}.z-camera-loading,.z-camera-error{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:white;text-align:center}.z-camera-loading svg,.z-camera-error svg{color:#dfa048}.z-camera-error p{max-width:380px;color:#c9bdb2;font-size:12px;line-height:1.6}.z-camera-error button{padding:11px 18px;border:0;border-radius:5px;background:#dfa048;font-weight:700;cursor:pointer}
        .z-face-jewel{position:absolute;z-index:8;pointer-events:none;height:auto;object-fit:contain;transform-origin:50% 8%;filter:drop-shadow(0 7px 7px rgba(0,0,0,.23));transition:opacity .15s ease}.z-necklace-overlay{transform-origin:50% 0}.z-face-guide{position:absolute;inset:0;z-index:7;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#fff;pointer-events:none}.z-face-guide-oval{width:min(290px,42%);aspect-ratio:.72;border:2px dashed rgba(255,255,255,.72);border-radius:50%;box-shadow:0 0 0 999px rgba(0,0,0,.08)}.z-face-guide span{padding:7px 12px;border-radius:999px;background:rgba(0,0,0,.52);font-size:11px}.z-tracking-badge{position:absolute;top:14px;left:14px;z-index:20;display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:999px;background:rgba(0,0,0,.48);color:white;font-size:10px;backdrop-filter:blur(7px)}.z-tracking-badge span{width:7px;height:7px;border-radius:50%;background:#5dd67a;box-shadow:0 0 0 3px rgba(93,214,122,.18)}.z-camera-controls{position:absolute;z-index:20;bottom:22px;left:50%;display:flex;align-items:center;gap:14px;transform:translateX(-50%)}.z-camera-controls button{width:45px;height:45px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.4);border-radius:50%;background:rgba(0,0,0,.45);color:white;cursor:pointer;-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px)}.z-camera-controls .z-capture-button{width:62px;height:62px;border:4px solid white;background:#d99538}
        .z-virtual-panel{overflow:auto;padding:25px 20px;border-left:1px solid rgba(255,255,255,.08);background:#fffaf4}.z-virtual-panel h3{margin:4px 0 7px;font:600 25px var(--z-serif)}.z-virtual-panel>p{margin-bottom:20px;color:#746a61;font-size:11px;line-height:1.6}.z-virtual-tabs{display:grid;grid-template-columns:1fr 1fr;gap:7px}.z-virtual-tabs button{padding:10px 8px;border:1px solid #e4d4c2;border-radius:5px;background:white;color:#4c4036;font-size:10px;cursor:pointer}.z-virtual-tabs button.active{border-color:#c77822;background:#c77822;color:white}.z-product-picker{width:100%;margin-top:12px;padding:10px;border:1px solid #e4d4c2;border-radius:5px;background:#fff;color:#4c4036;font-size:10px;outline:none}.z-selected-jewel{margin-top:10px;padding:10px;display:flex;align-items:center;gap:12px;border:1px solid #e7d7c5;border-radius:8px;background:white}.z-selected-jewel img{width:72px;height:72px;object-fit:cover;border-radius:6px}.z-selected-jewel div{display:flex;flex-direction:column}.z-selected-jewel small{color:#b06a20;font-size:8px;letter-spacing:.09em}.z-selected-jewel strong{margin-top:4px;font-size:11px}.z-virtual-tip{margin-top:20px;padding:14px;border:1px solid #ecd8bd;border-radius:7px;background:#fff4e6}.z-virtual-tip strong{color:#b4691c;font-size:10px}.z-virtual-tip p{margin:6px 0 0;color:#695d53;font-size:9px;line-height:1.55}
        @media(max-width:1100px){.z-live-products img{height:150px}}
        @media(max-width:800px){.z-live-tryon-section{grid-template-columns:1fr}.z-tryon-demo-phone{display:none}.z-live-how-steps{grid-template-columns:1fr}.z-virtual-overlay{padding:0}.z-virtual-studio{width:100vw;height:100dvh;max-height:none;border-radius:0}.z-virtual-main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}.z-virtual-panel{max-height:255px;border-left:0;border-top:1px solid #eadbca;padding:14px 16px}.z-virtual-panel h3{font-size:20px}.z-virtual-panel>p{display:none}.z-selected-jewel{margin-top:10px}.z-virtual-tip{display:none}}
      `}</style>
    </>
  );
}
