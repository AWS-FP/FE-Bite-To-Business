import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function IntroSection({ id, label, title, description, children, dark = false }: {
    id?: string;
    label: string;
    title: string;
    description?: string;
    children: ReactNode;
    dark?: boolean;
}) {
    return (
        <section id={id} className={`intro-section${dark ? ' intro-section--dark' : ''}`}>
            <div className="intro-wrap">
                <div className="intro-section__heading">
                    <p className="intro-kicker">{label}</p>
                    <h2>{title}</h2>
                    {description && <p>{description}</p>}
                </div>
                {children}
            </div>
        </section>
    );
}

export function IntroLink({ to, children, secondary = false }: { to: string; children: ReactNode; secondary?: boolean }) {
    return (
        <Link to={to} className={`intro-link${secondary ? ' intro-link--secondary' : ''}`}>
            {children}<ArrowRight size={17} aria-hidden="true" />
        </Link>
    );
}
