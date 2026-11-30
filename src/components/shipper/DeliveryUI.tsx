import type { ReactNode } from 'react';

export function SectionHeading({ number, eyebrow, title, description, action }: {
    number: string; eyebrow: string; title: string; description?: string; action?: ReactNode;
}) {
    return <div className="dl-page-heading"><div className="dl-page-heading-copy">
        <div className="dl-section-eyebrow"><span>{number}</span>{eyebrow}</div>
        <h1>{title}</h1>{description && <p>{description}</p>}
    </div>{action && <div className="dl-page-heading-actions">{action}</div>}</div>;
}

export function StatusBadge({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'warning' | 'neutral' | 'danger' }) {
    return <span className={`dl-status dl-status--${tone}`}>{children}</span>;
}

export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description?: string }) {
    return <div className="dl-empty-state"><span className="dl-panel-icon dl-panel-icon--yellow">{icon}</span>
        <h3>{title}</h3>{description && <p>{description}</p>}</div>;
}

export function InfoLine({ icon, children, muted = false }: { icon: ReactNode; children: ReactNode; muted?: boolean }) {
    return <p className={`dl-info${muted ? ' dl-info--muted' : ''}`}>{icon}<span>{children}</span></p>;
}

export function PanelHeading({ icon, tone = 'yellow', title, description, tag }: {
    icon: ReactNode; tone?: 'yellow' | 'green' | 'pink'; title: string; description?: string; tag?: ReactNode;
}) {
    return <div className="dl-panel-heading"><div className="dl-panel-title">
        <span className={`dl-panel-icon dl-panel-icon--${tone}`}>{icon}</span>
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    </div>{tag != null && <span className="dl-panel-tag">{tag}</span>}</div>;
}
