import type { ReactNode } from 'react';
import EditorialPhoto, { type EditorialPhotoKey } from './EditorialPhoto';
import './introHero.css';

type Props = {
    eyebrow: string;
    title: ReactNode;
    description: string;
    actions: ReactNode;
    photo: EditorialPhotoKey;
    detailPhotos?: EditorialPhotoKey[];
};

export default function IntroHero({ eyebrow, title, description, actions, photo, detailPhotos }: Props) {
    return (
        <section className={`intro-hero intro-hero--${photo}`}>
            <EditorialPhoto photo={photo} loading="eager" fetchPriority="high" className="intro-hero__image" />
            <div className="intro-hero__content intro-wrap">
                <div className="intro-hero__copy">
                    <p className="intro-kicker">{eyebrow}</p>
                    <h1>{title}</h1>
                    <p className="intro-hero__description">{description}</p>
                    <div className="intro-actions">{actions}</div>
                </div>
                {detailPhotos && (
                    <div className="intro-hero__detail">
                        {detailPhotos.map((detailPhoto) => (
                            <EditorialPhoto key={detailPhoto} photo={detailPhoto} className="intro-photo" />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
