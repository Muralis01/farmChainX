import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  Lightbulb,
  LightbulbOff,
  Loader2,
  Scan,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { BrowserQRCodeReader } from "@zxing/browser";

function extractVerifyUrl(text) {
  if (!text) return null;
  const match = text.match(/(?:verify\/)?([a-f0-9-]{36})/i);
  return match ? match[1] : null;
}

export default function QrScanner() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const readerRef = useRef(null);
  const controlsRef = useRef(null);

  const [isScanning, setIsScanning] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [usingFileUpload, setUsingFileUpload] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [scannerStatus, setScannerStatus] = useState("");

  function getReader() {
    if (!readerRef.current) {
      readerRef.current = new BrowserQRCodeReader();
    }
    return readerRef.current;
  }

  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  async function startCameraScan() {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Camera access is not supported in this browser.");
      return;
    }

    try {
      setIsScanning(true);
      setUsingFileUpload(false);
      setUploadedImageUrl(null);
      setScanResult(null);
      setScannerStatus("Opening camera...");

      const controls = await getReader().decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (result?.getText) {
            onScanSuccess(result.getText());
          }
        },
      );

      controlsRef.current = controls;
      setHasTorch(Boolean(controls?.switchTorch));
      setScannerStatus("Position the QR code within the frame");
    } catch (error) {
      console.error("Camera error:", error);
      setScannerStatus("");
      alert("Camera could not be opened. Please allow camera permission or use Upload Photo.");
      stopScanning();
    }
  }

  function stopScanning() {
    setIsScanning(false);
    setUsingFileUpload(false);
    setTorchEnabled(false);
    setUploadedImageUrl(null);
    setScannerStatus("");

    try {
      controlsRef.current?.stop?.();
    } catch {
      // Ignore scanner shutdown errors from already released camera controls.
    }

    controlsRef.current = null;

    try {
      readerRef.current?.reset?.();
    } catch {
      // Ignore reset errors from inactive QR readers.
    }

    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject = null;
    }
  }

  async function toggleTorch() {
    if (!controlsRef.current?.switchTorch) return;

    try {
      const nextState = !torchEnabled;
      await controlsRef.current.switchTorch(nextState);
      setTorchEnabled(nextState);
    } catch {
      alert("Torch control is not available on this device.");
    }
  }

  function onScanSuccess(result) {
    setScanResult(result);
    setIsScanning(false);
    setUsingFileUpload(false);
    setTorchEnabled(false);
    setScannerStatus("");
    stopScanning();
    setScanResult(result);
  }

  async function onFileSelected(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    setUploadedImageUrl(imageUrl);
    setIsScanning(false);
    setUsingFileUpload(true);
    setScanResult(null);
    setScannerStatus("Scanning uploaded image...");

    try {
      const image = new window.Image();
      image.src = imageUrl;

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });

      const result = await getReader().decodeFromImageElement(image);
      onScanSuccess(result.getText());
    } catch (error) {
      console.error("Image scan error:", error);
      alert("No QR code could be read from this image. Try the original QR image, a clearer crop, or better lighting.");
      restart();
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  }

  function restart() {
    stopScanning();
    setScanResult(null);
    setUploadedImageUrl(null);
  }

  function viewDetails() {
    const uuid = extractVerifyUrl(scanResult);
    if (uuid) {
      navigate(`/verify/${uuid}`);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        {/* <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600">
            <span className="text-3xl">🌾</span>
          </div>
          <h1 className="mb-2 text-3xl font-bold text-slate-800 md:text-4xl">
            Verify Product Authenticity
          </h1>
          <p className="text-slate-600">Scan QR code to verify blockchain registration</p>
        </div> */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {!isScanning && !scanResult ? (
            <div className="p-8">
              <div className="mb-8 text-center">
                <h2 className="mb-2 text-2xl font-bold text-slate-800">
                  Choose Scanning Method
                </h2>
                <p className="text-slate-600">Select how you'd like to scan the QR code</p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <button
                  type="button"
                  onClick={startCameraScan}
                  className="group relative rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-8 text-white shadow-lg transition-all hover:from-emerald-600 hover:to-teal-700 hover:shadow-xl"
                >
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:scale-110">
                      <ScanLine className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="mb-1 text-xl font-bold">Scan with Camera</h3>
                      <p className="text-sm text-emerald-100">Use your device camera</p>
                    </div>
                  </div>
                </button>

                <label className="group cursor-pointer">
                  <input type="file" accept="image/*" onChange={onFileSelected} className="hidden" />
                  <div className="relative h-full rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 p-8 text-white shadow-lg transition-all hover:from-blue-600 hover:to-cyan-700 hover:shadow-xl">
                    <div className="flex flex-col items-center gap-4">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:scale-110">
                        <Upload className="h-8 w-8" />
                      </div>
                      <div>
                        <h3 className="mb-1 text-xl font-bold">Upload Photo</h3>
                        <p className="text-sm text-blue-100">Select QR code image</p>
                      </div>
                    </div>
                  </div>
                </label>
              </div>

              <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">
                      Blockchain Verification
                    </p>
                    <p className="mt-1 text-sm text-emerald-700">
                      Each QR code is linked to product information stored permanently on the blockchain.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {isScanning && !usingFileUpload ? (
            <div className="relative bg-slate-900 p-4">
              <div className="relative overflow-hidden rounded-xl">
                <video ref={videoRef} className="block w-full" muted playsInline />

                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-0 rounded-xl border-2 border-emerald-500"></div>
                  <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-4 border-emerald-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"></div>
                </div>
              </div>

              <div className="mt-4 flex justify-center gap-4">
                {hasTorch ? (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`flex items-center gap-2 rounded-lg px-6 py-3 font-semibold text-white shadow-lg transition-all hover:shadow-xl ${
                      torchEnabled ? "bg-yellow-500" : "bg-slate-700"
                    }`}
                  >
                    {torchEnabled ? (
                      <Lightbulb className="h-5 w-5" />
                    ) : (
                      <LightbulbOff className="h-5 w-5" />
                    )}
                    Flashlight {torchEnabled ? "ON" : "OFF"}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={stopScanning}
                  className="flex items-center gap-2 rounded-lg bg-red-500 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:bg-red-600 hover:shadow-xl"
                >
                  <XCircle className="h-5 w-5" />
                  Cancel
                </button>
              </div>

              <p className="mt-4 text-center text-sm text-white">
                {scannerStatus || "Position the QR code within the frame"}
              </p>
            </div>
          ) : null}

          {usingFileUpload && uploadedImageUrl ? (
            <div className="p-8">
              <div className="space-y-6 text-center">
                <img
                  src={uploadedImageUrl}
                  alt="Uploaded QR preview"
                  className="mx-auto w-full max-w-md rounded-xl border-4 border-emerald-500 shadow-lg"
                />
                <div className="flex items-center justify-center gap-2 text-emerald-600">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <p className="text-lg font-semibold">{scannerStatus || "Scanning QR code..."}</p>
                </div>
                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-200 px-6 py-2 font-semibold text-slate-700 transition hover:bg-slate-300"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          {scanResult && !isScanning ? (
            <div className="space-y-6 p-8 text-center md:p-12">
              <div className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-12 w-12 text-emerald-600" />
              </div>

              <h2 className="text-3xl font-bold text-slate-800">Product Verified!</h2>
              <p className="text-lg text-slate-600">
                This product is authenticated on the blockchain
              </p>

              <div className="mx-auto max-w-md rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-left">
                <div className="mb-2 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-900">Verification Details</p>
                </div>
                <p className="break-all font-mono text-sm text-slate-700">{scanResult}</p>
              </div>

              <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-8 py-3 font-semibold text-white shadow-lg transition-all hover:from-emerald-600 hover:to-teal-700 hover:shadow-xl"
                >
                  <Scan className="h-5 w-5" />
                  Scan Another QR Code
                </button>
                <button
                  type="button"
                  onClick={viewDetails}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-8 py-3 font-semibold text-slate-700 transition-all hover:border-emerald-500 hover:text-emerald-600"
                >
                  <ArrowRight className="h-5 w-5" />
                  View Full Details
                </button>
              </div>
            </div>
          ) : null}

          <div className="border-t border-slate-200 bg-slate-50 py-6 text-center">
            <div className="flex items-center justify-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <p className="text-sm text-slate-600">
                <span className="font-semibold text-emerald-600">Secure Verification</span> • Blockchain-powered authenticity
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 text-center md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <Smartphone className="h-6 w-6 text-emerald-600" />
            </div>
            <h3 className="mb-1 font-semibold text-slate-800">Camera Access</h3>
            <p className="text-sm text-slate-600">Allow camera permission for live scanning</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <ImageIcon className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="mb-1 font-semibold text-slate-800">Upload Photo</h3>
            <p className="text-sm text-slate-600">Take a clear photo of the QR code</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-teal-100">
              <Zap className="h-6 w-6 text-teal-600" />
            </div>
            <h3 className="mb-1 font-semibold text-slate-800">Instant Results</h3>
            <p className="text-sm text-slate-600">Get verification in seconds</p>
          </div>
        </div>
      </div>
    </div>
  );
}
