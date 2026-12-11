import { BrowserRouter, Routes, Route, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "./context/AuthContext";
import { ShopProvider } from "./context/ShopContext";
import { LenisProvider } from "./components/motion/LenisProvider";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { Toaster } from "./components/ui/sonner";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductPage from "./pages/ProductPage";
import CollectionsPage from "./pages/CollectionsPage";
import OutfitStudio from "./pages/OutfitStudio";
import StoryPage from "./pages/StoryPage";
import JournalPage from "./pages/JournalPage";
import AuthPage from "./pages/AuthPage";
import AuthCallback from "./pages/AuthCallback";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderSuccess from "./pages/OrderSuccess";
import AccountPage from "./pages/AccountPage";
import AdminPage from "./pages/AdminPage";

function Layout() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#121212]">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

function AppRouter() {
  const location = useLocation();
  // Detect OAuth session synchronously during render (not useEffect) to avoid race conditions
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/outfit-studio" element={<OutfitStudio />} />
        <Route path="/story" element={<StoryPage />} />
        <Route path="/journal" element={<JournalPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:orderId" element={<OrderSuccess />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LenisProvider>
        <AuthProvider>
          <ShopProvider>
            <ScrollToTop />
            <AppRouter />
            <Toaster position="top-center" richColors />
          </ShopProvider>
        </AuthProvider>
      </LenisProvider>
    </BrowserRouter>
  );
}
