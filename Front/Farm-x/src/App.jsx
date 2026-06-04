import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppNavbar from "./components/AppNavbar";
import "./App.css";
import Footer from "./pages/Footer";
import Login from "./pages/login";
import Register from "./pages/Register";
import ConsumerDashboard from "./pages/ConsumerDashboard";
import DistributorDashboard from "./pages/DistributorDashboard";
import RetailerDashboard from "./pages/RetailerDashboard";
import Home from "./pages/Home";
import UploadProduct from "./pages/UploadProduct";
import VerifyProduct from "./pages/VerifyProduct";
import MyProducts from "./pages/MyProducts";
import Profile from "./pages/Profile";
import QrScanner from "./pages/QrScanner";
import AdminPortal from "./pages/AdminPortal";
import FreshnessDetector from "./pages/FreshnessDetector";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <AppNavbar />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/login/:role" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/register/:role" element={<Register />} />
            <Route path="/verify/:uuid" element={<VerifyProduct />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/dashboard/farmer" element={<Navigate to="/products/my" replace />} />
            <Route path="/products/upload" element={<UploadProduct />} />
            <Route path="/products/my" element={<MyProducts />} />
            <Route path="/scanner" element={<QrScanner />} />
            <Route path="/freshness" element={<FreshnessDetector />} />
            <Route path="/dashboard/consumer" element={<ConsumerDashboard />} />
            <Route path="/dashboard/distributor" element={<DistributorDashboard />} />
            <Route path="/dashboard/retailer" element={<RetailerDashboard />} />
            <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
            <Route path="/admin/overview" element={<AdminPortal />} />
            <Route path="/admin/users" element={<AdminPortal />} />
            <Route path="/admin/products" element={<AdminPortal />} />
            <Route path="/admin/promotion-requests" element={<AdminPortal />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
