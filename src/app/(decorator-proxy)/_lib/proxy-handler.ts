import { logger } from '@navikt/next-logger';
import { nanoid } from 'nanoid';
import { headers } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { getOboTokenFromRequest } from '@/lib/auth/oboToken';
import 'server-only';
import { hentModiaHeaders } from '@/lib/modia-headers';

const brukerMock = process.env.ENABLE_MOCK === 'enabled';

function lagProxyKall({ baseUrl, scope }: { baseUrl: string; scope: string }) {
    return async (request: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) => {
        if (brukerMock) {
            logger.info('Mock modus aktiv – proxy-kall blir ikke utført');
            return NextResponse.json({ message: 'Mock modus aktiv, proxy deaktivert' }, { status: 200 });
        }

        const headersList = await headers();
        const callId = headersList.get('x-trace-id') ?? nanoid();

        // 2. Hent OBO token
        const oboToken = await getOboTokenFromRequest(headersList, scope);
        if (!oboToken.ok) {
            const { error } = oboToken as { ok: false; error: Error };
            logger.error({
                message: 'OBO token feilet for proxy-kall',
                event: 'obo_token_exchange_failed',
                scope,
                traceId: callId,
                error,
            });
            return NextResponse.json(
                {
                    message: 'Autentisering feilet',
                },
                { status: 500 },
            );
        }

        // 3. Bygg url
        const { slug } = await params;
        const slugPath = slug.join('/');
        const queryString = request.nextUrl.searchParams.toString();
        const logUrl = `${baseUrl}/${slugPath}`;
        const targetUrl = `${baseUrl}/${slugPath}${queryString ? `?${queryString}` : ''}`;

        // 4. send av gårde
        logger.info(`Proxying ${request.method} to ${logUrl}`);

        try {
            const response = await fetch(targetUrl, {
                method: request.method,
                body: request.method !== 'GET' ? await request.text() : null,
                headers: hentModiaHeaders(oboToken.token, callId),
                redirect: 'manual',
            });

            if (!response.ok) {
                logger.warn(`Proxy failed: ${response.status} - ${logUrl}`);
            }

            // Egen håndtering av redirects
            if ([301, 302, 303, 307, 308].includes(response.status)) {
                const location = response.headers.get('location');
                if (!location) {
                    logger.error(`Redirect uten Location fra ${logUrl}`);
                    return NextResponse.json({ message: 'Proxy request feilet', callId }, { status: 502 });
                }
                return new NextResponse(null, {
                    status: response.status,
                    headers: { location },
                });
            }

            const contentType = response.headers.get('content-type');
            if (contentType?.includes('application/json')) {
                try {
                    return NextResponse.json(await response.json(), { status: response.status });
                } catch (jsonError) {
                    logger.error({
                        message: `Kunne ikke parse JSON fra ${targetUrl}`,
                        error: jsonError instanceof Error ? jsonError.message : String(jsonError),
                    });
                    return new NextResponse(null, { status: response.status });
                }
            }

            return new NextResponse(null, { status: response.status });
        } catch (error) {
            logger.error({
                message: `Fetch til ${logUrl} feilet`,
                error: error instanceof Error ? error.message : String(error),
            });
            return NextResponse.json({ message: 'Proxy request feilet', callId }, { status: 502 });
        }
    };
}

export { lagProxyKall };
