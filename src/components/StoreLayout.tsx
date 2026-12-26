import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { BagDrawer } from './BagDrawer';
import { ConciergeDrawer } from './ConciergeDrawer';

export function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BagDrawer />
      <ConciergeDrawer />
    </div>
  );
}
