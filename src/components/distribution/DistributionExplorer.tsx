import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin, Navigation, Search, Truck } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Map, Marker } from '@vietmap/vietmap-gl-js/dist/vietmap-gl';
import { deliveryMapCities } from '@/utils/deliveryMapCities';
import { ROUTES } from '@/router/routes';
import { isAxiosError } from 'axios';
import { publicHttp } from '@/services/axiosClient';
import { addressToCoordinates, coordinatesToAddress } from '@/services/geocodingService';
import { loadVietMap } from '@/services/delivery/vietmapService';
import { useAuthStore } from '@/store/admin/authStore';
import { useCartStore } from '@/store/customer/cartStore';
import { useQuoteDraftStore } from '@/store/customer/quoteDraftStore';
import '@vietmap/vietmap-gl-js/dist/vietmap-gl.css';

type Suggestion = { refId: string; display: string };
type Estimate = {
    address: string;
    lat: number;
    lng: number;
    distanceMetres: number;
    fee: number;
    coordinates: [number, number][];
};
const branches = {
    hcm: {
        name: 'Bitexco Financial Tower',
        ...deliveryMapCities.hcm,
    },
};
const tileKey = import.meta.env.VITE_VIETMAP_TILEMAP_KEY?.trim() ?? '';

/** Service area = the same bounding box the map is locked to for each branch city. */
function inServiceArea(city: 'hcm', lng: number, lat: number) {
    const [[minLng, minLat], [maxLng, maxLat]] = branches[city].bounds;
    return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat;
}

export default function DistributionExplorer({
    onAddressSelected,
    formOwner,
}: { onAddressSelected?: () => void; formOwner?: string } = {}) {
    const navigate = useNavigate();
    // Opened from the delivery-package form on /quotes: go straight back to that step.
    const [searchParams] = useSearchParams();
    const backToPackage =
        searchParams.get('returnTo') === 'quote-delivery' &&
        useCartStore.getState().items.length > 0;
    const { t, i18n } = useTranslation('storefront');
    const accountOwner = useAuthStore((state) => state.session?.user.id ?? 'guest');
    const owner = formOwner ?? accountOwner;
    const cartCount = useCartStore((state) => state.items.length);
    const updateForm = useQuoteDraftStore((state) => state.updateForm);
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<Map | null>(null);
    const markerRef = useRef<Marker | null>(null);
    const originMarkerRef = useRef<Marker | null>(null);
    const requestRef = useRef(0);
    // Chỉ phục vụ TP. Hồ Chí Minh.
    const city = 'hcm' as const;
    const [mode, setMode] = useState<'search' | 'map'>('search');
    const [point, setPoint] = useState<[number, number] | null>(null);
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [estimate, setEstimate] = useState<Estimate | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [mapError, setMapError] = useState(false);
    const [mapReady, setMapReady] = useState(false);
    const canSuggest = mode === 'search' && query.trim().length >= 2 && !loading && !estimate;

    const selectCoordinates = useCallback(
        async (lat: number, lng: number) => {
            const request = ++requestRef.current;
            setPoint([lng, lat]);
            setEstimate(null);
            setQuery('');
            setSuggestions([]);
            setError('');
            setLoading(true);
            const [addressResult, routeResult] = await Promise.allSettled([
                coordinatesToAddress(lat, lng),
                publicHttp.get<{ data: Estimate }>('/api/delivery-estimate/coordinates', {
                    params: { lat, lng, city },
                }),
            ]);
            if (request !== requestRef.current) return;
            if (addressResult.status === 'fulfilled') setQuery(addressResult.value.address);
            if (routeResult.status === 'fulfilled') {
                const result = routeResult.value.data.data;
                // BE đã đưa điểm về đường xe chạy gần nhất: dời marker ngay tới đó.
                markerRef.current?.setLngLat([result.lng, result.lat]);
                setPoint([result.lng, result.lat]);
                setEstimate(result);
            }
            if (addressResult.status === 'rejected') setError('distribution.errors.reverse');
            if (routeResult.status === 'rejected') {
                const unreachable =
                    isAxiosError(routeResult.reason) && routeResult.reason.response?.status === 422;
                setError(
                    unreachable ? 'distribution.errors.unreachable' : 'distribution.errors.route',
                );
                if (unreachable) setQuery('');
            }
            setLoading(false);
        },
        [city],
    );

    useEffect(() => {
        if (!tileKey || !mapContainer.current) return;
        let disposed = false;
        let map: Map | undefined;
        let observer: ResizeObserver | undefined;
        // Tính cả thời gian tải SDK để khung không chờ mãi nếu mạng chậm.
        const timeout = window.setTimeout(() => {
            if (!disposed) setMapError(true);
        }, 20000);
        loadVietMap()
            .then((vietmap) => {
                if (disposed || !mapContainer.current) return;
                map = new vietmap.Map({
                    container: mapContainer.current,
                    style: `https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=${encodeURIComponent(tileKey)}`,
                    center: branches.hcm.origin,
                    zoom: 13,
                    minZoom: 9,
                    maxZoom: 19,
                    maxBounds: branches.hcm.bounds,
                    attributionControl: { customAttribution: '© VIETMAP' },
                });
                mapRef.current = map;
                map.once('load', () => {
                    window.clearTimeout(timeout);
                    if (!disposed) {
                        setMapError(false);
                        setMapReady(true);
                    }
                });
                map.addControl(new vietmap.NavigationControl(), 'top-right');
                originMarkerRef.current = new vietmap.Marker({ color: '#123b2e' })
                    .setLngLat(branches.hcm.origin)
                    .addTo(map);
                observer = new ResizeObserver(() => map?.resize());
                observer.observe(mapContainer.current);
            })
            .catch(() => {
                window.clearTimeout(timeout);
                if (!disposed) setMapError(true);
            });
        return () => {
            disposed = true;
            window.clearTimeout(timeout);
            observer?.disconnect();
            markerRef.current = null;
            originMarkerRef.current = null;
            mapRef.current = null;
            map?.remove();
        };
    }, []);

    useEffect(() => {
        if (!mapReady || !mapRef.current) return;
        originMarkerRef.current?.setLngLat(branches[city].origin);
        mapRef.current.setMaxBounds(null);
        mapRef.current.jumpTo({ center: branches[city].origin, zoom: 13 });
        mapRef.current.setMaxBounds(branches[city].bounds);
    }, [city, mapReady]);

    useEffect(() => {
        if (!mapReady || !mapContainer.current) return;
        const controls = [
            ['.vietmapgl-ctrl-zoom-in', t('distribution.zoomIn')],
            ['.vietmapgl-ctrl-zoom-out', t('distribution.zoomOut')],
            ['.vietmapgl-ctrl-compass', t('distribution.resetBearing')],
        ];
        for (const [selector, label] of controls) {
            const button = mapContainer.current.querySelector<HTMLButtonElement>(selector);
            if (button) {
                button.title = label;
                button.setAttribute('aria-label', label);
            }
        }
        originMarkerRef.current
            ?.getElement()
            .setAttribute('aria-label', t('distribution.originMarker'));
        markerRef.current
            ?.getElement()
            .setAttribute('aria-label', t('distribution.deliveryMarker'));
    }, [mapReady, point, t]);

    useEffect(() => {
        const map = mapRef.current;
        markerRef.current?.remove();
        markerRef.current = null;
        if (!map || !mapReady || !point) return;
        let disposed = false;
        loadVietMap()
            .then((vietmap) => {
                if (disposed) return;
                const marker = new vietmap.Marker({ color: '#ff5a4e', draggable: true })
                    .setLngLat(point)
                    .addTo(map);
                marker.getElement().setAttribute('aria-label', t('distribution.deliveryMarker'));
                markerRef.current = marker;
                marker.on('dragend', () => {
                    const location = marker.getLngLat();
                    setMode('map');
                    void selectCoordinates(location.lat, location.lng);
                });
            })
            .catch(() => setMapError(true));
        return () => {
            disposed = true;
            markerRef.current?.remove();
            markerRef.current = null;
        };
    }, [point, mapReady, selectCoordinates, t]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !mapReady || mode !== 'map') return;
        function onMapClick(event: { lngLat: { lat: number; lng: number } }) {
            void selectCoordinates(event.lngLat.lat, event.lngLat.lng);
        }
        map.getCanvas().style.cursor = 'crosshair';
        map.on('click', onMapClick);
        return () => {
            map.getCanvas().style.cursor = '';
            map.off('click', onMapClick);
        };
    }, [mode, mapReady, selectCoordinates]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !mapReady || !estimate) return;
        let disposed = false;
        loadVietMap()
            .then((vietmap) => {
                if (disposed) return;
                map.addSource('delivery-route', {
                    type: 'geojson',
                    data: {
                        type: 'Feature',
                        properties: {},
                        geometry: { type: 'LineString', coordinates: estimate.coordinates },
                    },
                });
                map.addLayer({
                    id: 'delivery-route',
                    type: 'line',
                    source: 'delivery-route',
                    layout: { 'line-cap': 'round', 'line-join': 'round' },
                    paint: { 'line-color': '#2563eb', 'line-width': 5, 'line-opacity': 0.9 },
                });
                const bounds = new vietmap.LngLatBounds(
                    branches[city].origin,
                    branches[city].origin,
                );
                for (const coordinate of estimate.coordinates) bounds.extend(coordinate);
                bounds.extend([estimate.lng, estimate.lat]);
                map.fitBounds(bounds, { padding: 80, maxZoom: 15 });
            })
            .catch(() => setMapError(true));
        return () => {
            disposed = true;
            if (mapRef.current === map) {
                if (map.getLayer('delivery-route')) map.removeLayer('delivery-route');
                if (map.getSource('delivery-route')) map.removeSource('delivery-route');
            }
        };
    }, [estimate, mapReady, city]);

    useEffect(() => {
        if (!canSuggest) return;
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const response = await publicHttp.get<{ data: Suggestion[] }>(
                    '/api/delivery-estimate/addresses',
                    {
                        params: { q: query.trim(), city },
                        signal: controller.signal,
                    },
                );
                setSuggestions(response.data.data);
                setError('');
            } catch {
                if (!controller.signal.aborted) setError('distribution.errors.search');
            }
        }, 350);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, canSuggest, city]);

    async function selectAddress(suggestion: Suggestion) {
        const request = ++requestRef.current;
        setQuery(suggestion.display);
        setSuggestions([]);
        setLoading(true);
        setError('');
        try {
            const response = await publicHttp.get<{ data: Estimate }>('/api/delivery-estimate', {
                params: { refId: suggestion.refId, city },
            });
            if (request !== requestRef.current) return;
            const result = {
                ...response.data.data,
                address: response.data.data.address || suggestion.display,
            };
            setEstimate(result);
            setPoint([result.lng, result.lat]);
            setQuery(result.address || suggestion.display);
        } catch {
            if (request !== requestRef.current) return;
            setEstimate(null);
            setError('distribution.errors.estimate');
        } finally {
            if (request === requestRef.current) setLoading(false);
        }
    }

    async function searchAddress() {
        if (query.trim().length < 2) return;
        const request = ++requestRef.current;
        setLoading(true);
        setError('');
        try {
            const location = await addressToCoordinates(query.trim(), city);
            if (request !== requestRef.current) return;
            setMode('map');
            await selectCoordinates(location.lat, location.lng);
        } catch {
            if (request !== requestRef.current) return;
            setError('distribution.errors.geocode');
            setLoading(false);
        }
    }

    const outsideArea = !!estimate && !inServiceArea(city, estimate.lng, estimate.lat);

    function useAddress() {
        if (!estimate || !query.trim() || outsideArea) return;
        const address = query.trim();
        // Prefill the delivery-package form (step 3 of /quotes) with the exact point that was
        // priced here, so the package fee matches this estimate without re-geocoding the text.
        updateForm(owner, (form) => ({
            ...form,
            parcel: {
                ...form.parcel,
                address,
                city: 'HCM',
                addressRefId: undefined,
                latitude: estimate.lat,
                longitude: estimate.lng,
                fromProfile: false,
            },
        }));
        if (onAddressSelected) {
            onAddressSelected();
            return;
        }
        navigate(
            backToPackage
                ? `${ROUTES.QUOTES}?step=delivery`
                : cartCount > 0
                  ? ROUTES.QUOTES
                  : ROUTES.CATALOG,
        );
    }

    return (
        <section
            className="mt-6 grid items-stretch gap-4 lg:grid-cols-[minmax(300px,2fr)_minmax(0,3fr)]"
            aria-label={t('distribution.estimateTitle')}
        >
            <div className="min-w-0 rounded-xl border-2 border-solid border-store-ink bg-store-cream p-4 text-store-ink sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-store-yellow">
                        <Truck size={22} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-1">
                        <h2 className="m-0 font-subheading text-2xl leading-tight font-bold">
                            {t('distribution.estimateTitle')}
                        </h2>
                    </div>
                </div>
                <div className="mb-4 flex gap-3 border-b border-store-line pb-4">
                    <MapPin className="mt-1 shrink-0 text-store-green" size={20} />
                    <div>
                        <p className="m-0 font-label text-xs font-bold uppercase text-store-muted">
                            {t('distribution.origin')}
                        </p>
                        <p className="m-0 mt-1 font-bold">{branches[city].name}</p>
                        <p className="m-0 mt-1 text-sm text-store-muted">
                            {t('distribution.hcmAddress')}
                        </p>
                    </div>
                </div>
                <div
                    className="mb-4 flex gap-2"
                    role="group"
                    aria-label={t('distribution.addressMode')}
                >
                    <button
                        type="button"
                        aria-pressed={mode === 'search'}
                        onClick={() => {
                            setMode('search');
                            setSuggestions([]);
                        }}
                        className={`flex-1 rounded-lg border border-store-line px-3 py-2 text-sm font-bold ${mode === 'search' ? 'bg-store-green text-white' : 'bg-white text-store-ink'}`}
                    >
                        {t('distribution.enterAddress')}
                    </button>
                    <button
                        type="button"
                        aria-pressed={mode === 'map'}
                        onClick={() => {
                            setMode('map');
                            setSuggestions([]);
                        }}
                        className={`flex-1 rounded-lg border border-store-line px-3 py-2 text-sm font-bold ${mode === 'map' ? 'bg-store-green text-white' : 'bg-white text-store-ink'}`}
                    >
                        {t('distribution.chooseOnMap')}
                    </button>
                </div>
                {mode === 'map' && (
                    <p className="m-0 mb-3 text-sm text-store-muted">{t('distribution.mapHelp')}</p>
                )}
                <label
                    htmlFor="delivery-address-search"
                    className="font-label text-sm font-bold uppercase text-store-green"
                >
                    {t('distribution.deliveryAddress')}
                </label>
                <div className="relative mt-1.5">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-store-muted"
                        size={20}
                    />
                    <input
                        id="delivery-address-search"
                        value={query}
                        disabled={loading}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            if (mode === 'search') {
                                setEstimate(null);
                                setPoint(null);
                            }
                            setError('');
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && mode === 'search') {
                                event.preventDefault();
                                void searchAddress();
                            }
                        }}
                        placeholder={t('distribution.addressPlaceholder')}
                        autoComplete="off"
                        className="w-full rounded-lg border border-store-line bg-white py-2.5 pr-4 pl-12 font-body text-sm text-store-ink outline-none focus:border-store-green focus-visible:ring-1 focus-visible:ring-store-green"
                    />
                    {canSuggest && suggestions.length > 0 && (
                        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-store-line bg-white p-1 shadow-md">
                            {suggestions.map((item) => (
                                <li key={item.refId}>
                                    <button
                                        type="button"
                                        onClick={() => void selectAddress(item)}
                                        className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-store-ink hover:bg-surface-green"
                                    >
                                        {item.display}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                {loading && (
                    <p className="m-0 mt-2 text-sm text-store-muted" role="status">
                        {t('distribution.calculating')}
                    </p>
                )}
                {error && (
                    <p className="m-0 mt-2 text-sm text-red-700" role="alert">
                        {t(error)}
                    </p>
                )}
                <div className="mt-4 rounded-xl bg-surface-green p-4">
                    <div className="flex justify-between gap-4 text-sm">
                        <span>{t('distribution.distance')}</span>
                        <strong>
                            {estimate ? `${(estimate.distanceMetres / 1000).toFixed(1)} km` : '—'}
                        </strong>
                    </div>
                    <div className="mt-3 flex justify-between gap-4 border-t border-store-green/20 pt-3">
                        <span className="font-bold">{t('distribution.estimatedFee')}</span>
                        <strong className="text-xl text-store-green">
                            {estimate
                                ? estimate.fee === 0
                                    ? t('distribution.free')
                                    : new Intl.NumberFormat(
                                          i18n.resolvedLanguage === 'vi' ? 'vi-VN' : 'en-US',
                                          { style: 'currency', currency: 'VND' },
                                      ).format(estimate.fee)
                                : '—'}
                        </strong>
                    </div>
                </div>
                <p className="m-0 mt-3 text-sm text-store-muted">{t('distribution.feePolicy')}</p>
                {outsideArea && (
                    <p className="m-0 mt-3 text-sm text-red-700" role="alert">
                        {t('distribution.outsideArea', {
                            city: t('distribution.hcm'),
                        })}
                    </p>
                )}
                <button
                    type="button"
                    disabled={!estimate || !query.trim() || loading || outsideArea}
                    onClick={useAddress}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-store-yellow px-5 py-3 font-bold text-store-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {t(
                        onAddressSelected || backToPackage
                            ? 'distribution.useAddressBackToPackage'
                            : cartCount > 0
                              ? 'distribution.useAddressToQuote'
                              : 'distribution.useAddressToCatalog',
                    )}{' '}
                    <ArrowRight size={18} />
                </button>
                <p className="m-0 mt-2 text-xs text-store-muted">
                    {t(
                        onAddressSelected || backToPackage
                            ? 'distribution.useAddressHintBackToPackage'
                            : cartCount > 0
                              ? 'distribution.useAddressHintQuote'
                              : 'distribution.useAddressHintCatalog',
                    )}
                </p>
            </div>
            <div className="relative isolate min-h-[420px] min-w-0 overflow-hidden rounded-xl border-2 border-solid border-store-ink bg-store-cream lg:min-h-[620px]">
                {/* VietMap gắn CSS .vietmapgl-map { position: relative } lúc chạy, đè lên "absolute" của Tailwind
                    nếu đặt cùng một thẻ (khung cao 0px, bản đồ bị cắt mất). Lớp ngoài giữ vị trí, lớp trong để
                    thư viện vẽ bản đồ và cao 100%. */}
                <div className="absolute inset-0 z-0">
                    <div
                        ref={mapContainer}
                        className="h-full w-full"
                        aria-label={t('distribution.mapLabel')}
                    />
                </div>
                {tileKey && !mapReady && !mapError && (
                    <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status">
                        <span className="rounded-lg bg-white px-4 py-3 font-semibold text-store-ink shadow-sm">
                            {t('distribution.mapLoading')}
                        </span>
                    </div>
                )}
                {(!tileKey || mapError) && (
                    <div
                        className="absolute inset-0 grid place-items-center bg-store-cream p-6 text-center text-store-ink"
                        role="alert"
                    >
                        {!tileKey
                            ? t('distribution.mapNotConfigured')
                            : t('distribution.mapUnavailable')}
                    </div>
                )}
                <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-lg border border-store-line bg-white px-3 py-2 text-store-ink">
                    <Navigation size={18} className="text-store-green" />
                    <span className="text-sm font-bold">
                        {t('distribution.branch', { name: branches[city].name })}
                    </span>
                </div>
            </div>
        </section>
    );
}
