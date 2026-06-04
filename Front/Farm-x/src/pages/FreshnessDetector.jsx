import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  ImageUp,
  Leaf,
  Loader2,
  ScanSearch,
  Sparkles,
} from "lucide-react";

const AI_API_URL = import.meta.env.VITE_AI_API_URL || "http://localhost:8000";
const MIN_CAMERA_ZOOM = 1;
const MAX_CAMERA_ZOOM = 3;
const ZOOM_STEP = 0.25;

function getLevelClasses(level) {
  const normalized = level?.toLowerCase();
  if (normalized === "excellent") return "bg-emerald-100 text-emerald-800 ring-emerald-200";
  if (normalized === "good") return "bg-lime-100 text-lime-800 ring-lime-200";
  if (normalized === "average") return "bg-amber-100 text-amber-800 ring-amber-200";
  if (normalized === "poor") return "bg-red-100 text-red-700 ring-red-200";
  return "bg-slate-100 text-slate-700 ring-slate-200";
}

export default function FreshnessDetector() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [inputMode, setInputMode] = useState("upload");
  const [cameraZoom, setCameraZoom] = useState(1);

  const scoreWidth = useMemo(() => {
    if (!result) return "0%";
    return `${Math.max(0, Math.min(100, result.quality_score))}%`;
  }, [result]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    async function attachCamera() {
      if (!cameraOpen || !videoRef.current || !streamRef.current) return;

      videoRef.current.srcObject = streamRef.current;
      try {
        await videoRef.current.play();
      } catch (err) {
        setError(err.message || "Camera opened, but the preview could not start.");
      }
    }

    attachCamera();
  }, [cameraOpen]);

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }

  function setSelectedImage(nextFile) {
    setResult(null);
    setError("");
    setFile(nextFile || null);
    clearPreviewUrl();
    const nextPreviewUrl = nextFile ? URL.createObjectURL(nextFile) : "";
    previewUrlRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
  }

  function onImageChange(event) {
    setSelectedImage(event.target.files?.[0]);
  }

  function clearSelectedImage() {
    setSelectedImage(null);
    setError("");
    setResult(null);
  }

  async function openCamera() {
    setError("");
    setCameraLoading(true);
    setInputMode("camera");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera is not supported in this browser.");
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      setCameraOpen(true);
    } catch (err) {
      setError(err.message || "Unable to open camera. Allow camera permission and use localhost or HTTPS.");
    } finally {
      setCameraLoading(false);
    }
  }

  function closeCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
    setCameraZoom(1);
  }

  function updateCameraZoom(nextZoom) {
    setCameraZoom(Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, nextZoom)));
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError("Camera is not ready yet.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    const sourceWidth = video.videoWidth / cameraZoom;
    const sourceHeight = video.videoHeight / cameraZoom;
    const sourceX = (video.videoWidth - sourceWidth) / 2;
    const sourceY = (video.videoHeight - sourceHeight) / 2;
    context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Could not capture photo.");
          return;
        }

        const capturedFile = new File([blob], `freshness-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        setSelectedImage(capturedFile);
        setInputMode("upload");
        closeCamera();
      },
      "image/jpeg",
      0.92,
    );
  }

  async function detectFreshness(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a fruit image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${AI_API_URL}/freshness/predict`, {
        method: "POST",
        headers: {
          "Content-Type": file.type || "image/jpeg",
          "X-Filename": file.name,
        },
        body: file,
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.detail || "Freshness detection failed.");
      }

      setResult(payload);
    } catch (err) {
      setError(err.message || "Freshness detection failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="farmx-page">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-10">
        <div className="rounded-[8px] border border-emerald-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-700">AI Quality Check</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
                Fruit Freshness Detection
              </h1>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-emerald-700 text-white">
              <ScanSearch size={24} />
            </div>
          </div>

          <form onSubmit={detectFreshness} className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  closeCamera();
                  setInputMode("upload");
                }}
                className={`inline-flex items-center gap-2 rounded-[8px] px-5 py-3 text-sm font-black transition ${
                  inputMode === "upload"
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ImageUp size={18} />
                Upload Image
              </button>
              <button
                type="button"
                onClick={openCamera}
                disabled={cameraLoading}
                className={`inline-flex items-center gap-2 rounded-[8px] px-5 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:bg-slate-400 disabled:text-white ${
                  inputMode === "camera"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cameraLoading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
                {cameraLoading ? "Opening Camera" : "Use Camera"}
              </button>
            </div>

            {inputMode === "camera" ? (
              <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                <div className="overflow-hidden rounded-[8px] bg-slate-950">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="aspect-video w-full object-cover transition-transform duration-200"
                    style={{ transform: `scale(${cameraZoom})` }}
                    aria-label="Camera preview"
                  />
                </div>
                <div className="mt-4 rounded-[8px] border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => updateCameraZoom(cameraZoom - ZOOM_STEP)}
                      disabled={cameraZoom <= MIN_CAMERA_ZOOM}
                      className="h-10 w-10 rounded-[8px] border border-slate-200 text-lg font-black text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
                      aria-label="Zoom out"
                    >
                      -
                    </button>
                    <input
                      type="range"
                      min={MIN_CAMERA_ZOOM}
                      max={MAX_CAMERA_ZOOM}
                      step={ZOOM_STEP}
                      value={cameraZoom}
                      onChange={(event) => updateCameraZoom(Number(event.target.value))}
                      className="min-w-0 flex-1 accent-emerald-700"
                      aria-label="Camera zoom"
                    />
                    <button
                      type="button"
                      onClick={() => updateCameraZoom(cameraZoom + ZOOM_STEP)}
                      disabled={cameraZoom >= MAX_CAMERA_ZOOM}
                      className="h-10 w-10 rounded-[8px] border border-slate-200 text-lg font-black text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
                      aria-label="Zoom in"
                    >
                      +
                    </button>
                    <span className="w-14 text-right text-sm font-black text-slate-700">{cameraZoom.toFixed(2)}x</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    disabled={!cameraOpen}
                    className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    <Camera size={17} />
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={closeCamera}
                    className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <CameraOff size={17} />
                    Close Camera
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex min-h-[340px] cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed border-emerald-200 bg-emerald-50/50 p-5 text-center transition hover:border-emerald-400 hover:bg-emerald-50">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Selected fruit preview"
                    className="h-[300px] w-full rounded-[8px] object-contain"
                  />
                ) : (
                  <div className="max-w-sm">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[8px] bg-white text-emerald-700 shadow-sm">
                      <ImageUp size={28} />
                    </div>
                    <p className="mt-4 text-lg font-bold text-slate-900">Upload a fruit image</p>
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      JPG, PNG, WEBP, and BMP images are supported.
                    </p>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={onImageChange} className="sr-only" />
              </label>
            )}

            {file ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{file.name}</p>
                  <p className="text-xs font-semibold text-slate-500">{Math.ceil(file.size / 1024)} KB</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                    {loading ? "Detecting" : "Detect Freshness"}
                  </button>
                </div>
              </div>
            ) : null}
          </form>

          {error ? (
            <div className="mt-5 flex items-start gap-3 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <aside className="rounded-[8px] border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-500">Result</p>
              <h2 className="mt-1 text-2xl font-black text-slate-950">Freshness Level</h2>
            </div>
            <Leaf className="text-emerald-700" size={26} />
          </div>

          {result ? (
            <div className="mt-5 space-y-5">
              <div>
                <span
                  className={`inline-flex rounded-full px-4 py-2 text-sm font-black ring-1 ${getLevelClasses(
                    result.freshness_level,
                  )}`}
                >
                  {result.freshness_level}
                </span>
                <p className="mt-4 text-3xl font-black text-slate-950">{result.freshness}</p>
                <p className="mt-2 text-sm font-semibold text-slate-500">
                  Confidence: {Math.round((result.confidence || 0) * 100)}%
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-700">
                  <span>Quality score</span>
                  <span>{result.quality_score}/100</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: scoreWidth }} />
                </div>
              </div>

              <div className="rounded-[8px] border border-slate-200">
                <div className="border-b border-slate-100 px-4 py-3 text-sm font-black text-slate-900">
                  Model detections
                </div>
                <div className="divide-y divide-slate-100">
                  {result.detections?.length ? (
                    result.detections.map((item) => (
                      <div key={item.label} className="flex items-center justify-between gap-4 px-4 py-3">
                        <span className="text-sm font-semibold text-slate-700">{item.label}</span>
                        <span className="text-sm font-black text-emerald-700">
                          {Math.round(item.confidence * 100)}%
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm font-semibold text-slate-500">No detections returned.</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-[8px] bg-slate-50 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-slate-500">
                Upload an image and run detection to see the freshness level.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
