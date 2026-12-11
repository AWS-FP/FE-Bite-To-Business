import StorefrontLayout from '@/layouts/StorefrontLayout';
import DistributionHero from '@/components/distribution/DistributionHero';
import DistributionExplorer from '@/components/distribution/DistributionExplorer';

export default function DistributionNetworkPage() {
    return (
        <StorefrontLayout
            rootClassName="flex min-h-dvh flex-col bg-store-green text-store-cream"
            mainClassName="flex-1 py-10 sm:py-14"
        >
            <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
                <DistributionHero />
                <DistributionExplorer />
            </div>
        </StorefrontLayout>
    );
}
