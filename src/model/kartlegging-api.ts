import type { Bekreftelsesloesning, ProfilertTil } from '@navikt/arbeidssokerregisteret-utils/oppslag/v3';

type KartleggingsType = 'IDENTITETSNUMMER' | 'TILKNYTTET_KONTOR';

export type KartleggingPayload = {
    type: KartleggingsType;
    identitetsnummer?: string;
    kontorId?: string;
    kontorType?: 'ARBEIDSOPPFOLGING';
    ledigSiden?: string;
    paging?: {
        page: number;
        pageSize: number;
        sortOrder: 'DESC' | 'ASC';
    };
};

type Periode = {
    id: string;
    startet: string;
    avsluttet?: string;
};

type SortOrder = 'ASC' | 'DESC';

export type Kontortilknytning = {
    kontorId: string;
    kontorNavn: string;
    kontorType: string;
};

export type SisteRelevanteTiltak = {
     tittel: string;
     type: string;
     status: string;
     opphav: string;
     startDato: string;
}

export type Ledighetsperiode = {
    ledigSiden?: string;
    periode: Periode;
    opplysninger?: {
        id: string;
        tidspunkt: string;
    };
    profilering?: {
        id: string;
        profilertTil: ProfilertTil;
        tidspunkt: string;
    };
    egenvurdering?: {
        id: string;
        egenvurdertTil: ProfilertTil;
        tidspunkt: string;
    };
    bekreftelse?: {
        id: string;
        gjelderFra: string;
        gjelderTil: string;
        harJobbet: boolean;
        vilFortsette: boolean;
        bekreftelsesloesning: Bekreftelsesloesning;
    };
    bekreftelsePaaVegneAv: Bekreftelsesloesning[];
};

export type LedighetsperiodeKompakt = {
    ledigSiden?: string;
    periodeStartet: string;
    periodeAvsluttet?: string;
    egenvurdertTil?: ProfilertTil;
    bekreftelseHarJobbet?: boolean;
    bekreftelseVilFortsette?: boolean;
    bekreftelsePaaVegneAv: Bekreftelsesloesning[];
};

export type LedighetsperiodeKompaktV2 = {
    ledigSiden?: string;
    periodeStartet: string;
    periodeAvsluttet?: string;
    egenvurdertTil?: ProfilertTil;
    bekreftelseHarJobbet?: boolean;
    bekreftelseVilFortsette?: boolean;
    bekreftelsePaaVegneAv: Bekreftelsesloesning[];
};

export type Arbeidssoker = {
    id: number;
    identitetsnummer: string;
    fornavn: string;
    mellomnavn?: string;
    etternavn: string;
    ledighetsperioder: Ledighetsperiode[];
    kontortilknytninger: Kontortilknytning[];
};

export type ArbeidssokerKompakt = {
    id: number;
    aktorId: string;
    identitetsnummer: string;
    fornavn: string;
    mellomnavn?: string;
    etternavn: string;
    ledighetsperioder: LedighetsperiodeKompakt[];
    kontortilknytninger: Kontortilknytning[];
};

export type ArbeidssokerKompaktV2 = {
    id: number;
    aktorId: string;
    identitetsnummer: string;
    fornavn?: string;
    mellomnavn?: string;
    etternavn?: string;
    bekreftelsePaaVegneAv: Bekreftelsesloesning[]
    ledighetsperioder: LedighetsperiodeKompaktV2[];
    sisteRelevanteTiltak?: SisteRelevanteTiltak;
    kontortilknytninger: Kontortilknytning[];
};

export type ApiPaging = {
    page: number;
    pageSize: number;
    hitSize: number;
    totalCount: number;
    sortOrder: SortOrder;
};

export type KartleggingApiResponse = {
    arbeidssoekere: Arbeidssoker[];
    paging: ApiPaging;
};

export type KartleggingApiKompaktResponse = {
    arbeidssoekere: ArbeidssokerKompakt[];
    paging: ApiPaging;
};

export type KartleggingApiKompaktResponseV2 = {
    arbeidssoekere: ArbeidssokerKompaktV2[];
    paging: ApiPaging;
};
