import { http } from '@/services/axiosClient';
import type { ApiResponse } from '@/types/api';

/** Hồ sơ thói quen do BE tính (GET /api/ui-events/profile); quyết định có tự dựng khối AI cá nhân hóa không. */
export type UiProfileStatus = {
    personalized: boolean;
    evidenceEvents: number;
    minEvents: number;
    preferredView: 'table' | 'grid' | null;
    frequentSearches: string[];
    interestedIn: string[];
    suggestedPrompts: string[];
};

export async function getUiProfile(locale: 'vi' | 'en', signal?: AbortSignal): Promise<UiProfileStatus> {
    const { data } = await http.get<ApiResponse<UiProfileStatus>>('/api/ui-events/profile', {
        params: { locale },
        signal,
    });
    return data.data;
}
