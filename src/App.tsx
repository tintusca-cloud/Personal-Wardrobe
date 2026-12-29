import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Archive as ArchiveIcon, Heart, Layers, Luggage, Plus, Shirt } from 'lucide-react';
import Wardrobe from './pages/Wardrobe';
import Archive from './pages/Archive';
import ItemDetail from './pages/ItemDetail';
import ItemForm from './pages/ItemForm';
import Builder from './pages/Builder';
import Outfits from './pages/Outfits';
import OutfitDetail from './pages/OutfitDetail';
import Trips from './pages/Trips';
import TripForm from './pages/TripForm';
import TripDetail from './pages/TripDetail';
import Settings from './pages/Settings';
import Banners from './components/Banners';
import { ConfirmHost, Toaster } from './components/ui';

const tab = ({ isActive }: { isActive: boolean }) => `flex flex-col items-center gap-1 flex-1 py-2 text-[10px] tracking-wide ${isActive ? 'text-ink' : 'text-soft'}`;

export default function App() {
  const { pathname } = useLocation();
  const hideNav = pathname === '/add' || pathname === '/trips/new' || pathname.endsWith('/edit');
  return (
    <div className="max-w-md mx-auto min-h-screen relative">
      <Routes>
        <Route path="/" element={<Wardrobe />} />
        <Route path="/item/:id" element={<ItemDetail />} />
        <Route path="/item/:id/edit" element={<ItemForm />} />
        <Route path="/add" element={<ItemForm />} />
        <Route path="/create" element={<Builder />} />
        <Route path="/outfits" element={<Outfits />} />
        <Route path="/outfits/:id" element={<OutfitDetail />} />
        <Route path="/trips" element={<Trips />} />
        <Route path="/trips/new" element={<TripForm />} />
        <Route path="/trips/:id" element={<TripDetail />} />
        <Route path="/trips/:id/edit" element={<TripForm />} />
        <Route path="/archive" element={<Archive />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
      {!hideNav && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-paper/95 backdrop-blur border-t border-line z-40 flex items-end px-2" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <NavLink to="/" end className={tab}><Shirt size={22} strokeWidth={1.5} />Wardrobe</NavLink>
          <NavLink to="/create" className={tab}><Layers size={22} strokeWidth={1.5} />Create</NavLink>
          <NavLink to="/add" aria-label="Add item" className="mb-2 mx-1 w-12 h-12 rounded-full bg-ink text-paper flex items-center justify-center shadow-md"><Plus size={24} /></NavLink>
          <NavLink to="/outfits" className={tab}><Heart size={22} strokeWidth={1.5} />Outfits</NavLink>
           <NavLink to="/trips" className={tab}><Luggage size={22} strokeWidth={1.5} />Trips</NavLink>
          <NavLink to="/archive" className={tab}><ArchiveIcon size={22} strokeWidth={1.5} />Archive</NavLink>
        </nav>
      )}
      <Banners /><Toaster /><ConfirmHost />
    </div>
  );
}
