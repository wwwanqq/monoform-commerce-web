import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useAuthStore } from './store/authStore';
import { StoreLayout } from './components/StoreLayout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SetupsPage } from './pages/SetupsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AccountPage } from './pages/AccountPage';
import { OrdersPage } from './pages/OrdersPage';
import { SupportPage } from './pages/SupportPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminSeckillPage } from './pages/admin/AdminSeckillPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminAfterSalesPage } from './pages/admin/AdminAfterSalesPage';
import { AdminRiskPage } from './pages/admin/AdminRiskPage';
import { AdminAiStatusPage } from './pages/admin/AdminAiStatusPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const refreshSession = useAuthStore((s) => s.refreshSession);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* C-Side Curated Storefront */}
          <Route element={<StoreLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/setups" element={<SetupsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/support" element={<SupportPage />} />
          </Route>

          {/* B-Side Operations & Review Console */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="seckill" element={<AdminSeckillPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="after-sales" element={<AdminAfterSalesPage />} />
            <Route path="risk" element={<AdminRiskPage />} />
            <Route path="ai-status" element={<AdminAiStatusPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#FAFAF8',
            color: '#191919',
            border: '1px solid #E8E8E5',
            borderRadius: '6px',
            fontSize: '13px',
          },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;
