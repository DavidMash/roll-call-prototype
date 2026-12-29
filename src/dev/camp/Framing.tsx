import type { Feature } from '../../game/worldMap';
import { mapArt, grouped } from '../../components/WorldMap';
import type { Side } from './clearing';

export const treatments = ['Original', 'F1', 'F2', 'F3'] as const;
export type Frame = (typeof treatments)[number];
export type Motif = Feature | 'cactus';
export type Surround = {
  frame: Frame;
  reach: number;
  ambient: number;
  fuller?: boolean;
  shade: number;
  warmth: number;
  far?: Feature;
  ink: string;
};
export type Edge = Omit<Side, 'kind'> & { kind: Motif };

// Origin on the near shoreline or foundation. Positive x points into the clearing.
// Silhouettes continue behind the crop. Second path catches the fire on selected edges.
const trunk = 'M-18 4L17-6L25-41L30-475M19-7L51 1M23-30L4-66';
const bough =
  'M26-249L124-194M63-228L102-229M78-220L93-195M26-161L98-121M52-150L67-129M28-348L111-298M65-326L88-329M27-304L82-268M26-105L72-80';
const cottage = 'M-20-4L63-18V-222M-26-337L91-193L68-198M-12-290L67-199M62-18L86-13';
const pane = 'M8-158L42-147V-99L8-103ZM25-152V-101M8-129L42-123';
const stone = 'M-12-8L65-25V-245H47V-219H23V-249H-4M65-25L84-22M41-184V-137M-4-74H25V-50H57';
const flag = 'M51-7V-305L-39-265L51-226M46-15L25-6';
const fence = 'M-20-83L97-49M-10-39L97-24M26-5V-123H39V-8M83-14V-77H91V-14';
const wheat = 'M49-2L35-133M39-86L19-103M40-75L55-101M44-39L12-71M65-11L77-102M73-72L86-87M72-60L60-72';
const bank = 'M-10-74H96M-5-54H45M65-42H101M30-31H77M-15-16H31L56-7H83';
const bluff = 'M-21-230L38-164L22-116L78-63L91-22L49-6L-15-4';
const arch = 'M-20-8V-151Q-12-194 30-153L35-21';
const skyline = 'M-20-255L57-325L102-224L71-231V-17L-15-4';
const art: Record<Motif, [string, string]> = {
  pine: [trunk + bough, 'M18-8L25-41L26-148M52-147L98-121M76-221L124-194'],
  pines: [
    trunk + bough + 'M-9-376L19-338M-16-138L11-112M-8-105L18-81',
    'M19-7L51 1M25-41L26-161L98-121M76-221L124-194',
  ],
  dead: [trunk + 'M26-165L74-206L82-265M74-206L109-212M29-299L-6-343', 'M19-7L51 1M26-165L74-206'],
  cactus: [
    'M-10-2V-276Q9-316 30-278V-139Q63-129 63-172V-207Q75-231 90-204V-162Q89-101 30-105V-9L55-3',
    'M30-9V-105Q89-101 90-162V-195',
  ],
  houses: [cottage + pane, 'M62-18V-168M50-244L91-193M8-103L42-99'],
  barn: [cottage + 'M-12-133L44-123V-17M-13-121L42-22M-8-21L42-120', 'M62-18V-172M44-123V-17'],
  barracks: [
    cottage + 'M-5-147L48-130V-95L-6-102M9-142V-100M23-136V-98M36-134V-96',
    'M63-18V-177M48-130V-95',
  ],
  ruin: ['M-18-18L54-9L67-195L-7-268M-14-180L36-159L30-70L-15-79', 'M54-9L62-119M30-70L-1-77'],
  wall: [stone, 'M65-25V-206M57-50H25'],
  prison: [stone + 'M-4-178H30V-119H-8M11-178V-119', 'M65-25V-153M29-176V-119'],
  gate: [stone + arch, 'M30-153L35-21M65-25V-153'],
  watch: [skyline + 'M24-181H45V-123H24ZM-4-214L71-193', 'M71-17V-193M45-181V-123'],
  clock: [skyline + 'M32-214A34 34 0 1 1 31-214M32-201V-180L51-166', 'M71-17V-159M32-146A34 34 0 0 0 66-180'],
  gear: [
    'M-4-3L18-104M-20-280A96 96 0 0 1-20-88M-13-243A60 60 0 0 1-13-125M44-256L62-276M75-192H101M40-110L61-86',
    'M76-184Q74-124 21-98M40-110L61-86',
  ],
  flag: [flag, 'M51-7V-162M46-15L25-6'],
  formation: [flag + 'M85-21V-198L56-177L85-159', 'M85-21V-159M51-7V-153'],
  grass: [wheat + 'M29-8L-9-99M92-7L102-65', 'M49-2L44-39L12-71M65-11L73-72'],
  field: [fence + 'M-10-131L10-200M45-104L57-157', 'M39-8V-105M91-14V-73M42-65L97-49'],
  garden: [fence + 'M0-141H67V-103H0M56-140V-104', 'M39-8V-105M91-14V-73'],
  mill: [
    'M-20-4L63-13L30-225H-13M10-234L86-335L103-320ZM10-234L112-173L102-152ZM10-234L-36-177M10-234L-58-287M4-16V-79H29V-20',
    'M63-13L42-148M10-234L102-152',
  ],
  peaks: ['M-24-385L86-169L53-150L102-46L71-15H-22M-5-275L24-241L40-260M53-150L9-97', 'M53-150L102-46L71-15'],
  rock: [bluff + 'M22-116L-6-91M78-63L29-43L-3-55', 'M22-116L78-63L91-22L49-6'],
  pond: [bank + 'M3-104H39M52-88H86', 'M30-31H77M65-42H101'],
  reeds: [bank + 'M28-45L20-162M28-74L55-132M37-48L70-94', 'M28-45L23-113M65-42H101'],
  water: [bank + 'M-18-103H69M13-121H24', 'M65-42H101M56-7H83'],
};
function canopy(k: Motif) {
  if (/pine|dead/.test(k)) return 'M-12-442L182-316L120-328M62-394L151-388M111-363L133-330';
  if (/water|pond|reeds|field|grass|garden/.test(k)) return 'M-18-178L18-111L4-83M6-132L67-196';
  if (/rock|peaks|cactus/.test(k)) return 'M-36-430L69-319L41-255L-24-193';
  return 'M-44-437L164-291L124-297L-17-391M26-367V-314';
}
export function Framing({
  config,
  w,
  h,
  ground,
  sides,
  id,
}: {
  config: Surround;
  w: number;
  h: number;
  ground: number;
  sides: Edge[];
  id: string;
}) {
  const { frame, reach, ambient, shade, warmth, far, ink } = config;
  const open = frame === 'F1',
    close = frame === 'F3';
  const unit = w / 700,
    portrait = h > w;
  const depth = Math.min(h * 0.25, 154);
  return (
    <g data-layer="surroundings" fill="none" strokeLinejoin="round" strokeLinecap="round">
      {far && (
        <path
          d={grouped[far] || mapArt[far]}
          transform={
            'translate(' +
            w * 0.554 +
            ' ' +
            (ground - Math.min(h * 0.24, 144)) +
            ') scale(' +
            unit * 1.1 +
            ')'
          }
          stroke={ink}
          strokeWidth="1.35"
          opacity=".19"
        />
      )}
      {sides.map(({ kind: k, district }, i) => {
        const key = id + 'edge' + i;
        const [outline, rim] = art[k];
        const tone = district
          ? ink
          : /pine|grass|garden|cactus/.test(k)
            ? '#54ad98'
            : /field|mill|barn/.test(k)
              ? '#be9968'
              : '#729bb9';
        const size = (open ? 0.78 : close ? 1.22 : 1) * reach * (i ? 0.94 : 1);
        const forest = /pine|dead/.test(k);
        const low = /cactus|rock|grass|reeds|field|garden|water|pond/.test(k);
        const sx = unit * Math.min(size, close ? 1.25 : open ? 0.86 : 1.08),
          sy = Math.min(h / 480, portrait ? (forest ? 1.52 : low ? 0.95 : 1.18) : 1.23) * size;
        const base = ground - depth * (i ? 0.31 : 0.49);
        const x = open ? 6 : close ? -9 : 0;
        return (
          <g key={i} transform={i ? 'translate(' + w + ' 0) scale(-1 1)' : undefined}>
            <defs>
              <linearGradient id={key} gradientUnits="userSpaceOnUse" x1="0" x2="100">
                <stop stopColor={tone} stopOpacity="0" />
                <stop
                  offset={0.08 + shade * (close ? 0.21 : 0.13)}
                  stopColor={tone}
                  stopOpacity={0.72 / (0.61 + (close ? 0.68 : 0.39) * shade)}
                />
                <stop offset=".82" stopColor={tone} />
              </linearGradient>
              <linearGradient id={key + 'fall'} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="white" stopOpacity="0" />
                <stop offset=".38" stopColor="white" stopOpacity={close ? 0.77 : 0.61} />
                <stop offset=".85" stopColor="white" />
              </linearGradient>
              <mask id={key + 'mask'} maskUnits="userSpaceOnUse" x="0" y="0" width={w * 0.38} height={h}>
                <rect width={w * 0.38} height={ground + 10} fill={'url(#' + key + 'fall)'} />
              </mask>
            </defs>
            <g
              mask={'url(#' + key + 'mask)'}
              strokeWidth={2}
              opacity={Math.min(1, ambient) * (open ? 0.69 : close ? 0.92 : 0.9)}
              style={ambient > 1 ? { filter: 'brightness(' + ambient + ')' } : undefined}
            >
              <g stroke={'url(#' + key + ')'}>
                {!open && (
                  <path
                    d={
                      'M-12 ' +
                      (base - 37) +
                      'l' +
                      w * 0.104 +
                      ' 8 ' +
                      w * 0.056 +
                      ' -6 ' +
                      w * 0.06 +
                      ' 6m-32 11h42'
                    }
                    opacity=".24"
                  />
                )}
                <g transform={'translate(' + x + ' ' + base + ') scale(' + sx + ' ' + sy + ')'}>
                  {config.fuller && /^pines?$/.test(k) && (
                    <path d="M49-236L68-211M95-210L119-213M67-138L94-141M51-92L60-77M48-290L68-289M84-314L99-296" />
                  )}
                  {!open && k === 'pines' && (
                    <path d={trunk + bough} transform="translate(66 -49) scale(.47 .73)" opacity=".6" />
                  )}
                  {!open && /houses|barn|barracks/.test(k) && (
                    <path d="M62-172L105-132H63M98-131V-14L111-11" opacity=".71" />
                  )}
                  {close && (
                    <path
                      d={
                        forest
                          ? 'M-9-264L106-225L123-237M66-240L89-220M-5-89L63-57M10-77L22-59'
                          : low
                            ? 'M-4-12L51-41L92-27L121-3M3-6L73-9'
                            : 'M-23-61L46-47L98-66V-23L51-9L-17-16M48-47V-9'
                      }
                      opacity=".66"
                    />
                  )}
                  <path d={outline} />
                  {close && <path d={canopy(k)} opacity=".95" />}
                </g>
              </g>
              <g
                data-reflection=""
                transform={'translate(' + x + ' ' + base + ') scale(' + sx + ' ' + sy + ')'}
              >
                <path stroke="#ffc074" d={rim} opacity={Math.min(1, (i ? 0.57 : 0.35) * warmth)} />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}
