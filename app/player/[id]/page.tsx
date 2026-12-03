import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import CountUp from '@/app/components/CountUp';
import Icon from '@/app/components/Icons';
import PlayerActions from '@/app/components/PlayerActions';
import { Breadcrumb, Dash, SentMark, TeamLogo } from '@/app/components/ui';
import { playerPhoto } from '@/lib/player-photos';
import { getPlayers } from '@/lib/players';
import { teamLogo } from '@/lib/teams';
import {
  REGION_NAMES,
  SUBREGIONS,
  copySettingsText,
  longDate,
  regionLabel,
  regionBadge,
  regionSegment,
  sensLabel,
  teamHref,
  teamLabel,
  type Player,
} from '@/lib/player-model';

// Fully static: built once per deploy, never regenerated, so visitors cause no
// ISR writes. New data goes live on the next rebuild (see lib/players.ts).
export const revalidate = false;

// Only paths built during the deploy exist. Anything else (bots guessing ids,
// lowercase or misspelled URLs) gets a plain 404 instead of a new cached page.
export const dynamicParams = false;

// Build every current player's page during the deploy. Players added later get a
// page on the next rebuild. A Supabase error fails the build (see lib/players.ts).
export async function generateStaticParams() {
  const players = await getPlayers();
  return players.map((p) => ({ id: String(p.id) }));
}

// One lookup shared by generateMetadata and the page itself (the player list is
// read once per render through React `cache` in lib/players.ts).
async function findPlayer(id: string) {
  const players = await getPlayers();
  const player = players.find((p) => String(p.id) === id) ?? null;
  return { players, player };
}

// Runs BEFORE the page loads to generate the Discord/Google tags
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { player } = await findPlayer(id);

  // If the player isn't found, fallback to default
  if (!player) {
    return { title: 'Player Not Found' };
  }

  const description = `${player.name}'s Rainbow Six Siege settings: ${
    sensLabel(player) ? `sens ${sensLabel(player)}, ` : ''
  }${player.dpi !== null ? `${player.dpi} DPI, ` : ''}${
    player.fov !== null ? `${player.fov} FOV, ` : ''
  }and gear on R6Sens.`;

  return {
    title: `${player.name} settings: sens, DPI and gear`,
    description,
    openGraph: {
      title: `${player.name}${player.team ? ` (${player.team})` : ''} | R6Sens`,
      description,
    },
  };
}

// ---------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------

// The player sheet: settings and gear in two matching panels, side by side on
// tablet and desktop, so every value is readable at a glance without scrolling.
// Related values share a row (H / V, ADS 1x / 2.5x, mouse and pad...), like the
// original R6Sens configuration table, so there are few rows and little dead space.

type Part = string | number | null;

/** Two values in one row: "35 / 58". A missing half shows a dash. */
function NumPair({ parts, sep = '/' }: { parts: Part[]; sep?: string }) {
  return (
    <span className="inline-flex items-baseline gap-x-2 whitespace-nowrap">
      {parts.map((v, i) => (
        <span key={i} className="inline-flex items-baseline gap-x-2">
          {i > 0 && <span className="text-[0.6em] text-muted">{sep}</span>}
          {v === null ? <Dash label="Not shared yet" /> : <CountUp text={String(v)} />}
        </span>
      ))}
    </span>
  );
}

/** Gear row: "Logitech X2 · Lethal Gear Saturn Pro". Wraps rather than cuts off. */
function GearPair({ parts }: { parts: (string | null)[] }) {
  const shared = parts.filter((v): v is string => !!v);
  if (shared.length === 0) return <span className="text-muted">Not shared yet</span>;
  return (
    <>
      {parts.map((v, i) => (
        <span key={i}>
          {i > 0 && <span className="px-2 text-muted">&middot;</span>}
          {v ?? <span className="text-muted">not shared</span>}
        </span>
      ))}
    </>
  );
}

function SheetRow({ label, children, kind }: { label: string; children: React.ReactNode; kind: 'num' | 'gear' }) {
  return (
    <div className="flex min-h-[64px] flex-1 items-center justify-between gap-6 border-t border-line px-5 py-3 md:min-h-[76px] md:px-6">
      <dt className="shrink-0 text-[13px] text-muted md:text-[14px]">{label}</dt>
      <dd
        className={
          kind === 'num'
            ? 'num text-right text-[32px] md:text-[40px]'
            : 'min-w-0 text-right text-[16px] font-medium leading-snug md:text-[18px]'
        }
      >
        {children}
      </dd>
    </div>
  );
}

function SheetPanel({ id, title, note, children }: { id: string; title: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col border border-line bg-panel">
      <div className="flex items-baseline justify-between gap-4 px-5 py-4 md:px-6">
        <h2 id={id} className="display text-[28px] md:text-[32px]">
          {title}
        </h2>
        {note && <p className="text-[13px] text-muted">{note}</p>}
      </div>
      <dl className="flex flex-1 flex-col">{children}</dl>
    </section>
  );
}

// Each stat has a fixed width, so a long sens such as "54 / 54" never pushes
// the DPI of one row out of line with the rows above and below it.
function Stat({
  label,
  value,
  className = '',
}: {
  label: string;
  value: string | number | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[12px] text-muted">{label}</p>
      <p className="num mt-1 whitespace-nowrap text-[26px] md:text-[28px]">{value ?? <Dash />}</p>
    </div>
  );
}

function CompactRow({ p }: { p: Player }) {
  return (
    <li>
      <Link
        href={`/player/${p.id}`}
        prefetch={false}
        className="flex items-center justify-between gap-4 bg-panel px-5 py-4 transition-colors duration-[120ms] hover:bg-line"
      >
        <div className="min-w-0">
          <p className="display truncate text-[28px] leading-none">{p.name}</p>
          <p className="mt-1 truncate text-[12px] text-muted">{teamLabel(p)}</p>
        </div>
        {/* Phone: DPI and sens. Tablet: plus ADS 1x. Desktop: the full in-game line. */}
        <div className="flex shrink-0 items-center gap-5 desk:gap-6">
          <Stat label="DPI" value={p.dpi} className="w-[52px] md:w-[58px]" />
          <Stat label="Sens" value={sensLabel(p)} className="w-[88px] md:w-[100px]" />
          <Stat label="ADS 1x" value={p.ads1x} className="hidden w-[48px] md:block" />
          <Stat label="ADS 2.5x" value={p.ads25x} className="hidden w-[56px] desk:block" />
          <Stat label="FOV" value={p.fov} className="hidden w-[40px] desk:block" />
          <Icon name="chevron-right" size={18} className="text-muted" />
        </div>
      </Link>
    </li>
  );
}

// ---------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------
export default async function PlayerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { players, player } = await findPlayer(id);

  if (!player) {
    notFound();
  }

  const isPlayerSource = player.source === 'player';
  const regionName = player.subregion
    ? SUBREGIONS[player.subregion].name
    : player.region
      ? REGION_NAMES[player.region]
      : player.regionRaw;
  const updated = longDate(player.updatedAt);

  // Teammates and similar setups
  const teammates = player.team
    ? players.filter((p) => p.id !== player.id && p.status === 'active' && p.team === player.team)
    : [];
  const teammateIds = new Set(teammates.map((p) => p.id));
  const myH = player.sensH !== null ? parseFloat(player.sensH) : NaN;
  const similar =
    player.dpi !== null && Number.isFinite(myH)
      ? players
          .filter((p) => {
            if (p.id === player.id || teammateIds.has(p.id)) return false;
            if (p.dpi !== player.dpi || p.sensH === null) return false;
            const h = parseFloat(p.sensH);
            return Number.isFinite(h) && Math.abs(h - myH) <= 1;
          })
          .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
          .slice(0, 3)
      : [];

  const teamUrl = teamHref(player);
  const group = player.status === 'retired' ? 'retired' : 'free-agent';
  const crumbs = [
    { label: 'Database', href: '/' },
    { label: regionLabel(player), href: `/regions/${encodeURIComponent(regionSegment(player))}` },
    player.team
      ? { label: player.team, href: teamUrl ?? undefined }
      : {
          label: teamLabel(player),
          href: `/regions/${encodeURIComponent(regionSegment(player))}/${group}`,
        },
    { label: player.name },
  ];

  // Right side of the hero: the player's photo, or else a faint team logo.
  // Free agents and retired players without a photo keep the full-width name.
  const photo = playerPhoto(player.id);
  const logo = player.status === 'active' ? teamLogo(player.team) : null;
  const art: { kind: 'photo' | 'logo'; src: string } | null = photo
    ? { kind: 'photo', src: photo }
    : logo
      ? { kind: 'logo', src: logo }
      : null;

  // Name size: as big as the page allows (200px desktop, 168px phone), shrinking for long names.
  // Next to the photo or logo (tablet and up) the name gets 60% of the width.
  const nameChars = Math.max(player.name.length, 1);
  const nameStyle: React.CSSProperties = {
    fontSize: `min(var(--name-max), calc(var(--avail) / ${(nameChars * 0.5).toFixed(2)}))`,
  };
  const availClass = art
    ? '[--avail:min(100vw_-_40px,1344px)] md:[--avail:calc((100vw_-_64px)_*_0.6)] desk:[--avail:calc(min(100vw_-_96px,1344px)_*_0.6)]'
    : '[--avail:min(100vw_-_40px,1344px)]';

  return (
    <main id="main" className="pb-4">
      {/* --- BREADCRUMB + ACTIONS --- */}
      <div className="page flex flex-col gap-5 pt-6 md:flex-row md:items-center md:justify-between md:pt-8">
        <Breadcrumb items={crumbs} />
        <PlayerActions name={player.name} copyText={copySettingsText(player)} />
      </div>

      {/* --- HERO --- */}
      <header className="page relative mt-6 md:mt-8 md:flex md:min-h-[300px] md:items-end">
        {/* Phone: the photo sits above the name and fades into it. */}
        {photo && (
          <div className="fade-bottom relative -mb-10 ml-auto h-[300px] w-[78%] max-w-[340px] md:hidden">
            <Image src={photo} alt="" fill priority sizes="340px" className="object-contain object-bottom" />
          </div>
        )}

        {/* Tablet and desktop: photo (or faint team logo) on the right, across from the
            name. It stays inside the header so it never covers the settings sheet. */}
        {art && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute right-5 top-0 bottom-0 hidden w-[38%] md:right-8 desk:right-12 ${
              art.kind === 'photo'
                ? 'fade-bottom md:block'
                : 'items-center justify-center p-10 md:flex desk:p-14'
            }`}
          >
            {art.kind === 'photo' ? (
              <Image
                src={art.src}
                alt=""
                fill
                priority
                sizes="(min-width: 1200px) 520px, 38vw"
                className="object-contain object-bottom"
              />
            ) : (
              <div className="relative h-full max-h-[300px] w-full">
                <Image
                  src={art.src}
                  alt=""
                  fill
                  sizes="(min-width: 1200px) 420px, 30vw"
                  className="object-contain opacity-[0.07] grayscale"
                />
              </div>
            )}
          </div>
        )}

        <div className={`relative flex w-full flex-wrap items-end gap-x-10 gap-y-5 ${art ? 'md:max-w-[60%]' : ''}`}>
          <h1
            className={`display [--name-max:168px] md:[--name-max:200px] ${availClass}`}
            style={nameStyle}
          >
            {player.name}
          </h1>
          <div className="pb-3 md:pb-6">
            <div className="flex items-center gap-3">
              <TeamLogo
                team={player.team}
                kind={player.team ? 'team' : group}
                size={32}
                priority
                badge={regionBadge(player)}
              />
              <p className="text-[18px] font-semibold md:text-[22px]">
                {teamUrl ? (
                  <Link href={teamUrl} className="transition-colors duration-[120ms] hover:text-accent">
                    {player.team}
                  </Link>
                ) : (
                  teamLabel(player)
                )}{' '}
                <span className="font-normal text-muted">{regionName}</span>
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              {isPlayerSource && <SentMark />}
              {updated && <p className="text-[13px] text-muted md:text-[14px]">Updated {updated}</p>}
            </div>
          </div>
        </div>
      </header>

      {/* --- SETTINGS + GEAR: one sheet, two matching panels --- */}
      <div className="page relative mt-10 grid gap-4 md:mt-12 md:grid-cols-2 md:gap-6">
        <SheetPanel id="settings-heading" title="Settings" note="Copied in this order">
          <SheetRow kind="num" label="Sensitivity H / V">
            <NumPair parts={[player.sensH, player.sensV]} />
          </SheetRow>
          <SheetRow kind="num" label="ADS 1x / 2.5x">
            <NumPair parts={[player.ads1x, player.ads25x]} />
          </SheetRow>
          <SheetRow kind="num" label="DPI · Multiplier">
            <NumPair parts={[player.dpi, player.multiplier]} sep="·" />
          </SheetRow>
          <SheetRow kind="num" label="FOV · Aspect ratio">
            <NumPair parts={[player.fov, player.aspectRatio]} sep="·" />
          </SheetRow>
        </SheetPanel>

        <SheetPanel
          id="gear-heading"
          title="Gear"
          note={isPlayerSource ? 'Straight from the player' : 'From public sources'}
        >
          <SheetRow kind="gear" label="Mouse · Pad">
            <GearPair parts={[player.mouse, player.mousepad]} />
          </SheetRow>
          <SheetRow kind="gear" label="Keyboard · Switches">
            <GearPair parts={[player.keyboard, player.switches]} />
          </SheetRow>
          <SheetRow kind="gear" label="Headset · In-ears">
            <GearPair parts={[player.headset, player.inEars]} />
          </SheetRow>
          <SheetRow kind="gear" label="Monitor">
            <GearPair parts={[player.monitor]} />
          </SheetRow>
        </SheetPanel>
      </div>

      {/* --- ALSO ON <TEAM> and SIMILAR SETUPS --- */}
      {(teammates.length > 0 || similar.length > 0) && (
        <div className="page mt-16 grid gap-12 md:mt-20 md:grid-cols-2 md:gap-6">
          {teammates.length > 0 && (
            <section aria-labelledby="teammates-heading">
              <h2 id="teammates-heading" className="display text-[32px] md:text-[40px]">
                Also on {player.team}
              </h2>
              <ul className="mt-5 flex flex-col gap-3">
                {teammates.map((p) => (
                  <CompactRow key={p.id} p={p} />
                ))}
              </ul>
            </section>
          )}
          {similar.length > 0 && (
            <section aria-labelledby="similar-heading">
              <h2 id="similar-heading" className="display text-[32px] md:text-[40px]">
                Similar setups
              </h2>
              <ul className="mt-5 flex flex-col gap-3">
                {similar.map((p) => (
                  <CompactRow key={p.id} p={p} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
