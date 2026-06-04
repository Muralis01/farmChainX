import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { extractUserRole, getDashboardPath, getStoredUser } from "../utils/auth";

const SUPPORTED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function getTodayString() {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function UploadProduct() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const storedUser = getStoredUser();

  const [cropName, setCropName] = useState("");
  const [soilType, setSoilType] = useState("");
  const [pesticides, setPesticides] = useState("");
  const [harvestDate, setHarvestDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [gpsLocation, setGpsLocation] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const today = getTodayString();

  if (!storedUser) {
    return <Navigate to="/login/farmer" replace />;
  }

  const userRole = extractUserRole(storedUser);

  if (userRole !== "FARMER") {
    return <Navigate to={getDashboardPath(userRole)} replace />;
  }

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function onFileSelected(event) {
    const file = event.target.files && event.target.files[0];

    if (!file) {
      setErrorMessage("");
      return;
    }

    if (!SUPPORTED_MIME_TYPES.includes(file.type)) {
      setErrorMessage("Unsupported file format. Please upload PNG, JPG, GIF.");
      setImageFile(null);
      setPreviewUrl(null);
      resetFileInput();
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage(
        `File size must be less than 10MB. Your file is ${(
          file.size /
          1024 /
          1024
        ).toFixed(2)}MB.`,
      );
      setImageFile(null);
      setPreviewUrl(null);
      resetFileInput();
      return;
    }

    setErrorMessage("");
    setImageFile(file);

    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  }

  function detectGPS() {
    if (!navigator.geolocation) {
      alert("GPS not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setGpsLocation(`${lat},${lng}`);
        alert("GPS detected");
      },
      (error) => {
        console.warn("GPS error", error);
        alert("Unable to detect GPS");
      },
    );
  }

  async function uploadProduct(event) {
    event.preventDefault();
    setErrorMessage("");

    if (!cropName.trim()) {
      setErrorMessage("Please enter a crop name.");
      return;
    }

    if (!harvestDate) {
      setErrorMessage("Please select a harvest date.");
      return;
    }

    if (!expiryDate) {
      setErrorMessage("Please select an expiry date.");
      return;
    }

    if (!imageFile) {
      setErrorMessage("Please select a product image.");
      return;
    }

    if (harvestDate > today) {
      setErrorMessage("Harvest date cannot be in the future.");
      return;
    }

    if (expiryDate < harvestDate) {
      setErrorMessage("Expiry date cannot be earlier than harvest date.");
      return;
    }

    setLoading(true);

    try {
      const token = storedUser?.token;
      const formData = new FormData();
      formData.append("cropName", cropName.trim());
      formData.append("soilType", soilType.trim());
      formData.append("pesticides", pesticides.trim());
      formData.append("harvestDate", harvestDate);
      formData.append("expiryDate", expiryDate);
      formData.append("gpsLocation", gpsLocation.trim());
      formData.append("image", imageFile);

      const response = await fetch("http://localhost:8080/api/products/upload", {
        method: "POST",
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : undefined,
        body: formData,
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw data;
      }

      alert(`Product uploaded! ID = ${data.id}`);
      navigate("/products/my");
    } catch (error) {
      console.error("Upload error full:", error);
      const serverMessage =
        error?.message ||
        error?.error ||
        error?.statusText ||
        "Upload failed!";
      alert(`Upload failed: ${serverMessage}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">
            Register New Product
          </h1>
          <p className="text-slate-600">
            Add your agricultural product to the blockchain-verified registry
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <form onSubmit={uploadProduct} className="p-6 md:p-8 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Crop Name <span className="text-red-500">*</span>
              </label>
              <input
                value={cropName}
                onChange={(event) => setCropName(event.target.value)}
                required
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                placeholder="e.g., Basmati Rice, Red Onion, Organic Tomato"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Soil Type
                </label>
                <input
                  value={soilType}
                  onChange={(event) => setSoilType(event.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  placeholder="e.g., Loamy, Red Soil, Clay"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Pesticides Used
                </label>
                <input
                  value={pesticides}
                  onChange={(event) => setPesticides(event.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  placeholder="e.g., None, Neem Oil, Organic"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Harvest Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={harvestDate}
                  onChange={(event) => setHarvestDate(event.target.value)}
                  max={today}
                  required
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Expiry Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(event) => setExpiryDate(event.target.value)}
                  min={harvestDate || undefined}
                  required
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                GPS Location
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={gpsLocation}
                  readOnly
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400"
                  placeholder="Click button to auto-detect location"
                />
                <button
                  type="button"
                  onClick={detectGPS}
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold rounded-lg shadow-sm hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Detect GPS
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                GPS coordinates will be recorded for product authenticity
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Product Image <span className="text-red-500">*</span>
              </label>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-emerald-500 transition">
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={onFileSelected}
                  accept="image/*"
                  required
                  id="fileInput"
                  className="hidden"
                />
                <label htmlFor="fileInput" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-slate-700 font-medium">
                        Click to upload product image
                      </p>
                      <p className="text-sm text-slate-500 mt-1">
                        PNG, JPG up to 10MB
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              {previewUrl ? (
                <div className="mt-6">
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                    <div className="flex items-start gap-4">
                      <img
                        src={previewUrl}
                        alt="Product preview"
                        className="w-32 h-32 object-cover rounded-lg border-2 border-emerald-500"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <svg className="w-5 h-5 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          <p className="font-semibold text-emerald-700">
                            Image uploaded successfully
                          </p>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          Your product image is ready for registration
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {errorMessage ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            ) : null}

            <div className="border-t border-slate-200 pt-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-blue-900">
                      Blockchain Registration
                    </p>
                    <p className="text-sm text-blue-700 mt-1">
                      Your product will be registered on the blockchain with a
                      unique QR code for verification and traceability.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !imageFile}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-lg font-semibold py-4 rounded-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : null}
              <span>
                {loading ? "Registering Product..." : "Register Product & Generate QR"}
              </span>
            </button>

            <p className="text-center text-sm text-slate-500">
              <span className="text-red-500">*</span> Required fields
            </p>
          </form>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-slate-600">
            Secured by{" "}
            <span className="font-semibold text-emerald-600">FarmChainX</span>{" "}
            Blockchain Technology
          </p>
        </div>
      </div>
    </div>
  );
}
