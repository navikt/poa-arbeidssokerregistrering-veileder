'use server';

import { logger } from '@navikt/next-logger';
import { headers } from 'next/headers';
import { authenticatedFetch } from '@/lib/authenticatedFetch';
import { isFeatureEnabledWithContext } from '@/lib/unleash/feature-flags';
import type {
    ApiPaging,
    ArbeidssokerKompakt,
    ArbeidssokerKompaktV2,
    KartleggingApiKompaktResponse,
    KartleggingApiKompaktResponseV2,
    KartleggingPayload,
} from '@/model/kartlegging-api';

const brukerMock = process.env.ENABLE_MOCK === 'enabled';

export type KartleggingApiKompaktResult = {
    arbeidssoekere: ArbeidssokerKompakt[];
    paging?: ApiPaging;
    error?: Error;
    manglerTilgang?: boolean;
};

export type KartleggingApiKompaktResultV2 = {
    arbeidssoekere: ArbeidssokerKompaktV2[];
    paging?: ApiPaging;
    error?: Error;
    manglerTilgang?: boolean;
};

async function hentMockData(): Promise<KartleggingApiKompaktResponse> {
    return (await import('@/lib/mocks/kartlegging-kompakt.json', { with: { type: 'json' } }))
        .default as unknown as KartleggingApiKompaktResponse;
}

async function hentMockDataV2(): Promise<KartleggingApiKompaktResponseV2> {
    return (await import('@/lib/mocks/kartlegging-kompakt-v2.json', { with: { type: 'json' } }))
        .default as unknown as KartleggingApiKompaktResponseV2;
}

/**
 * Hvem skal se hva?
 * - lokalt viser vi statisk mock data
 * - i dev bruker vi unleash og ekte api data
 * - i prod bruker vi unleash og mock data (kun kontor 4154 i starten)
 */

const KARTLEGGING_API_URL = process.env.KARTLEGGING_API_URL;
const KARTLEGGING_API_SCOPE = `api://${process.env.NAIS_CLUSTER_NAME}.paw.paw-arbeidssoekerregisteret-api-kartlegging/.default`;

async function getKartlegging(enhetsId: string | null): Promise<KartleggingApiKompaktResult | null> {
    if (!enhetsId) {
        return null;
    }

    // Lokalt: alltid vis mock uten feature flag-sjekk
    if (brukerMock) {
        return hentMockData();
    }

    // Dev og prod: sjekk feature flag
    const erAktivert = await isFeatureEnabledWithContext('arbeidssokerregistrering-for-veileder.oversikten', {
        enhetsId,
    });

    if (!erAktivert) {
        return null;
    }

    logger.info({ enhetsId, event: 'kartlegging_aktivert' }, 'Kartlegging er aktivert for kontor');

    // Dev: hent fra ekte API
    if (!KARTLEGGING_API_URL) {
        logger.error('Feil ved henting av kartlegging api url');
        return {
            arbeidssoekere: [],
            error: new Error('Klarte ikke å hente kartlegging api url'),
        };
    }

    const result = await authenticatedFetch<KartleggingApiKompaktResponse, KartleggingPayload>({
        url: `${KARTLEGGING_API_URL}/api/v1/arbeidsledighet`,
        scope: KARTLEGGING_API_SCOPE,
        headers: await headers(),
        method: 'POST',
        body: {
            type: 'TILKNYTTET_KONTOR',
            kontorId: enhetsId,
            paging: {
                page: 1,
                pageSize: 500,
                sortOrder: 'DESC',
            },
        },
    });

    if (!result.ok) {
        logger.error({ event: 'kartlegging_feil', httpStatus: result.status }, 'Feil ved henting av kartlegging');
        return { arbeidssoekere: [], error: result.error };
    }

    logger.info({ enhetsId, event: 'kartlegging_suksess' }, 'Kartleggingdata er hentet');

    return result.data;
}

async function getKartleggingV2(enhetsId: string | null): Promise<KartleggingApiKompaktResultV2 | null> {
    if (!enhetsId) {
        return null;
    }

    // Lokalt: alltid vis mock uten feature flag-sjekk
    if (brukerMock) {
        return hentMockDataV2();
    }

    // Dev og prod: sjekk feature flag
    const erAktivert = await isFeatureEnabledWithContext('arbeidssokerregistrering-for-veileder.oversikten', {
        enhetsId,
    });

    if (!erAktivert) {
        return null;
    }

    logger.info({ enhetsId, event: 'kartlegging_aktivert' }, 'Kartlegging er aktivert for kontor');

    // Dev: hent fra ekte API
    if (!KARTLEGGING_API_URL) {
        logger.error('Feil ved henting av kartlegging api url');
        return {
            arbeidssoekere: [],
            error: new Error('Klarte ikke å hente kartlegging api url'),
        };
    }

    const result = await authenticatedFetch<KartleggingApiKompaktResponseV2, KartleggingPayload>({
        url: `${KARTLEGGING_API_URL}/api/v2/arbeidsledighet`,
        scope: KARTLEGGING_API_SCOPE,
        headers: await headers(),
        method: 'POST',
        body: {
            type: 'TILKNYTTET_KONTOR',
            kontorId: enhetsId,
            paging: {
                page: 1,
                pageSize: 500,
                sortOrder: 'DESC',
            },
        },
    });

    if (!result.ok) {
        logger.error({ event: 'kartlegging_feil', httpStatus: result.status }, 'Feil ved henting av kartlegging');
        return { arbeidssoekere: [], error: result.error };
    }

    logger.info({ enhetsId, event: 'kartlegging_suksess' }, 'Kartleggingdata er hentet');

    return result.data;
}

export { getKartlegging, getKartleggingV2 };
