import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/router/routes';
import { usePartnerBrands } from '@/hooks/customer/usePartnerBrands';
import useIntroCopy from './useIntroCopy';

export default function LandingPartners() {
    const copy = useIntroCopy();
    const { brands } = usePartnerBrands();
    const firstGroup = useRef<HTMLUListElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const [scrolling, setScrolling] = useState(false);

    useEffect(() => {
        if (!viewport.current || !firstGroup.current) return;
        const width = viewport.current;
        const group = firstGroup.current;
        const observer = new ResizeObserver(() => setScrolling(group.scrollWidth > width.clientWidth));
        observer.observe(width);
        observer.observe(group);
        return () => observer.disconnect();
    }, [brands]);

    if (!brands.length) return null;

    return (
        <section className="intro-brands">
            <div className="intro-wrap">
                <div className="intro-brands__heading">
                    <h2>{copy('Thương hiệu trong danh mục', 'Brands in the catalog')}</h2>
                    <Link to={ROUTES.BRANDS}>{copy('Xem tất cả', 'View all')}</Link>
                </div>
                <div ref={viewport} className="intro-brands__viewport">
                    <div className="intro-brands__track" data-scroll={scrolling}>
                        {[0, ...(scrolling ? [1] : [])].map((copyIndex) => (
                            <ul ref={copyIndex === 0 ? firstGroup : undefined} key={copyIndex} aria-hidden={copyIndex > 0 || undefined}>
                                {brands.map((brand) => (
                                    <li key={brand.id}>
                                        <Link to={brand.path} tabIndex={copyIndex > 0 ? -1 : undefined}>
                                            <img src={brand.logoUrl ?? undefined} alt="" loading="lazy" decoding="async"
                                                onError={(event) => { event.currentTarget.hidden = true; }} />
                                            <span>{brand.name}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
