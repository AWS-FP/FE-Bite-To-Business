import { useState } from 'react';
import StorefrontLayout from '@/layouts/StorefrontLayout';
import { HomeModelProvider } from '@/components/customer/home/HomeModel';
import CoverflowSlider from '@/components/customer/CoverflowSlider';
import PartnerStrip from '@/components/customer/home/PartnerStrip';
import LandingHero from '@/components/landing/LandingHero';
import LandingPersonalization from '@/components/landing/LandingPersonalization';
import LandingPainPoints from '@/components/landing/LandingPainPoints';
import LandingCatalog from '@/components/landing/LandingCatalog';
import LandingBusinessSolution from '@/components/landing/LandingBusinessSolution';
import LandingImpact from '@/components/landing/LandingImpact';
import LandingSegments from '@/components/landing/LandingSegments';
import LandingCTA from '@/components/landing/LandingCTA';
import FeaturedCatalog from '@/components/landing/FeaturedCatalog';
import IntroNavigation from '@/components/landing/IntroNavigation';

export default function LandingPage() {
    const [category, setCategory] = useState('all');
    const [view, setView] = useState<'grid' | 'table'>('grid');

    return (
        <HomeModelProvider>
            <StorefrontLayout rootClassName="flex min-h-dvh flex-col bg-store-green text-store-cream">
                <IntroNavigation />
                <LandingHero />
                <CoverflowSlider />
                <PartnerStrip />
                <FeaturedCatalog />
                <LandingCatalog category={category} view={view} setCategory={setCategory} setView={setView} />
                <LandingPainPoints />
                <LandingBusinessSolution />
                <LandingImpact />
                <LandingSegments />
                <LandingPersonalization />
                <LandingCTA />
            </StorefrontLayout>
        </HomeModelProvider>
    );
}
