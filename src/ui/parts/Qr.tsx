/**
 * Qr.tsx
 * What it does: shows a QR code, and reads one with the camera.
 * Why it exists: it moves a case or a result between devices with no internet. Pictures from
 * the camera are read on this device and never saved.
 */
import { useEffect, useRef, useState, type JSX } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import s from './qr.module.css';

/** The most text one QR code can hold at the lowest error level. */
const QR_LIMIT = 2900;

export function QrCode({ text, label }: { text: string; label: string }): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  const fits = text.length <= QR_LIMIT;
  useEffect(() => {
    if (!ref.current || !fits) return;
    const look = { margin: 2, width: 560, color: { dark: '#16211f', light: '#ffffff' } };
    QRCode.toCanvas(ref.current, text, { errorCorrectionLevel: 'L', ...look }).catch(
      () => undefined,
    );
  }, [text, fits]);
  if (!fits) return <p>This case is too long for a QR code. Send the file instead.</p>;
  return <canvas ref={ref} className={s.code} role="img" aria-label={label} />;
}

interface ScannerProps {
  hint: string;
  /** Called once with the text. Must not change between renders. */
  onRead: (text: string) => void;
}

export function QrScanner({ hint, onRead }: ScannerProps): JSX.Element {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    const paper = document.createElement('canvas');
    const pen = paper.getContext('2d', { willReadFrequently: true });

    const look = (): void => {
      const v = video.current;
      if (stopped || !v || !pen) return;
      if (v.videoWidth > 0) {
        paper.width = v.videoWidth;
        paper.height = v.videoHeight;
        pen.drawImage(v, 0, 0);
        const picture = pen.getImageData(0, 0, paper.width, paper.height);
        const found = jsQR(picture.data, picture.width, picture.height);
        if (found?.data) {
          stopped = true;
          onRead(found.data);
          return;
        }
      }
      frame = requestAnimationFrame(look);
    };

    const open = async (): Promise<void> => {
      const camera = { facingMode: 'environment', width: { ideal: 1280 } };
      stream = await navigator.mediaDevices.getUserMedia({ video: camera });
      if (stopped || !video.current) {
        stream.getTracks().forEach((t) => t.stop()); // the screen closed while we waited
        return;
      }
      video.current.srcObject = stream;
      await video.current.play();
      frame = requestAnimationFrame(look);
    };
    open().catch(() => setProblem('The camera is not available. Use a file or a link instead.'));

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onRead]);

  return (
    <div className={s.scanner}>
      <p role="status">{problem || hint}</p>
      {!problem && <video ref={video} playsInline muted aria-label="Camera" />}
    </div>
  );
}
