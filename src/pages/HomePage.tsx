import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import StorefrontLayout from '../layouts/StorefrontLayout';
import CoverflowSlider from '../components/customer/CoverflowSlider';
import { HomeModelProvider } from '../components/customer/home/HomeModel';
import PartnerStrip from '../components/customer/home/PartnerStrip';
import CategorySection from '../components/customer/home/CategorySection';
import ProductsSection from '../components/customer/home/ProductsSection';
import CombosSection from '../components/customer/home/CombosSection';
import CommitmentSection from '../components/customer/home/CommitmentSection';
import NewArrivalsSection from '../components/customer/home/NewArrivalsSection';
import HomeMoment from '../components/customer/home/HomeMoment';
import { useAuthStore } from '@/store/admin/authStore';

export default function HomePage() {
    const { hash } = useLocation();
    const isLoggedIn = useAuthStore((state) => Boolean(state.session?.user));
    useEffect(() => {
        if (!hash) return;
        const id = decodeURIComponent(hash.slice(1));
        const frame = window.requestAnimationFrame(() =>
            document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        );
        return () => window.cancelAnimationFrame(frame);
    }, [hash]);
    return (
        <HomeModelProvider>
            <StorefrontLayout rootClassName="flex min-h-screen flex-col bg-store-green text-white">
                <CoverflowSlider />
                <PartnerStrip />
                {/* Customer: các khối gợi ý riêng xen giữa các section, tải dần khi khách cuộn tới (HomeMoment). */}
                <HomeMoment slot="reorder" />
                <CategorySection />
                <HomeMoment slot="forYou" showMore />
                <ProductsSection />
                <HomeMoment slot="recentlyViewed" />
                <CombosSection />
                <HomeMoment slot="favorites" />
                {!isLoggedIn && <CommitmentSection />}
                {/* Cuối trang, ngay trên footer: sản phẩm vừa thêm vào catalog. */}
                <NewArrivalsSection />
            </StorefrontLayout>
        </HomeModelProvider>
    );
}
