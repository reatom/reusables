//! A drag leaves a brush stroke while the Pan key is still down.
use super::*;
use cues::pressed::*;
use ui::*;

#[derive(Debug)]
pub struct Story;

fn harbor<'a>() -> Svgr<'a> {
    svgr!(<g>
        <rect x="-500" width="2300" height="620" fill="url(#sky)"/>
        <circle cx="1176" cy="248" r="90" fill="#ffefac"/>
        <path d="M-500 325L-180 217L-42 262L79 249L270 307L453 272L684 333L921 310L1090 322L1406 233L1530 265L1800 176V422H-500Z" fill="#ac96af"/>
        <path d="M-500 343L-290 274L-124 310L-20 305L142 341L293 333L451 365L938 340L1125 365L1378 302L1470 309L1800 230V422H-500Z" fill="#676794"/>
        <path d="M-500 352H1800V670H-500Z" fill="#387a9a"/>
        <path d="M-500 352H1800V397L1432 404L1596 413L1090 419L996 408L847 423L352 410L-500 439Z" fill="#60a7b3"/>
        <g fill="none" stroke-linecap="round">
            <path d="M1092 359H1254M1140 372H1229M1082 384H1186M1132 401H1220M1160 425H1191" stroke="#ffe0a2" stroke-width="8"/>
            <path d="M-380 381H-170M-94 416H26M57 396H178M315 363H385M338 446H492M617 432H723M815 477H986M1260 439H1434M1480 370H1608" stroke="#a9dad7" stroke-width="6"/>
            <path d="M450 210q17 -6 28 11q6 -20 26 -20M520 170q14 -4 22 9q6 -16 21 -15M550 233q10 -4 20 7q4 -13 17 -13" stroke="#343557" stroke-width="6"/>
        </g>
        <g transform="translate(251 365)">
            <path d="M0 -143V10" stroke="#29294a" stroke-width="5"/>
            <path d="M-9 -127Q-37 -57 -104 -7H-9Z" fill="#fff1d2"/>
            <path d="M10 -110Q61 -50 62 -7H10Z" fill="#ffb569"/>
            <path d="M-113 3H78L54 29H-82Z" fill="#303352"/>
            <path d="M-111 32H66" stroke="#cdf2e2" stroke-width="6" stroke-linecap="round"/>
        </g>
        <path d="M510 386L579 358L715 343L774 313L910 317L957 346L1030 351L1090 386Z" fill="#333357"/>
        <path d="M579 358L746 313H912L957 346L825 335L751 359L686 354L631 373Z" fill="#557476"/>
        <path d="M846 329V288L883 259L923 288V329Z" fill="#ffeac4"/>
        <path d="M836 292L883 250L933 292Z" fill="#984358"/>
        <path d="M872 329V303H892V329Z" fill="#353252"/>
        <g transform="translate(793 0)">
            <path d="M0 166V137" stroke="#2b2948" stroke-width="5"/>
            <path d="M-29 198V166H29V198Z" fill="#ffdb83" stroke="#333357" stroke-width="7"/>
            <path d="M-40 167L0 142L40 167ZM-47 194H47V205H-47Z" fill="#333357"/>
            <path d="M-29 205H29L50 337H-50Z" fill="#fff2d6"/>
            <path d="M-33 230H33L39 264H-39ZM-44 294H44L50 337H-50Z" fill="#c74a49"/>
            <path d="M8 205H29L50 337H16Z" fill="#44214f" opacity="0.22"/>
            <path d="M-8 337V317A8 8 0 0 1 8 317V337ZM-5 241H5V256H-5Z" fill="#29294a"/>
        </g>
        <path d="M509 390H899M956 390H1088M63 467H238M534 488H597" stroke="#bce2da" stroke-width="6" stroke-linecap="round"/>
    </g>)
}

fn button<'a>(
    x: f32,
    label: &'static str,
    icon: &'static str,
    active: f32,
    color: &'static str,
) -> Svgr<'a> {
    svgr!(<g transform={Transform::translate(x, 18.)}>
        <rect width="210" height="72" rx="16" fill={BG}/>
        <rect width="210" height="72" rx="16" fill={color} opacity={active}/>
        <path d={icon} fill="none" stroke={if active > 0.5 { PAPER } else { SOFT }} stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        {bold(label, 75., 49., 36, if active > 0.5 { PAPER } else { TEXT })}
    </g>)
}

fn editor<'a>(f: &Frame, start: f32, fixed: bool) -> Svgr<'a> {
    let down = show(f, start);
    let release = show(f, start + RELEASE);
    let magnify = show(f, start + ZOOM) - release;
    let pan = down - magnify - if fixed { 0. } else { release };
    let scale = 1. + 0.15 * go(f, start + ZOOM);
    let drag = go(f, start + DRAG);
    let (dx, dy) = (360. * drag, 70. * drag);
    let picture = zoom(810., 254., scale, harbor());
    let picture = if fixed {
        at(dx, dy, picture)
    } else if drag > 0. {
        svgr!(<g>{picture}
            <path d={format!("M628 240l{dx} {dy}")} fill="none" stroke="#eb1744" stroke-width="26" stroke-linecap="round"/>
        </g>)
    } else {
        picture
    };
    let pointer = cursor(
        f,
        &[
            (0., 523., 330.),
            (start + ZOOM - 0.75, 1106., 65.),
            (start + RELEASE + 0.15, 628., 240.),
            (start + DRAG, 988., 310.),
            (start + DRAG + 0.75, 1060., 362.),
        ],
        &[start + ZOOM, start + DRAG],
    );
    let restored = if fixed { release } else { 0. };
    svgr!(<g>
        {card(1620., 520., "#ffffff", HAIR)}
        <g clip-path="url(#canvas)">{picture}</g>
        <rect x="34" y="24" width="64" height="66" rx="12" fill="#b9bbd6"/>
        <g transform={Transform::translate(0., 7. * down)}>
            <rect x="34" y="18" width="64" height="64" rx="12" fill={BG} stroke="#b9bbd6" stroke-width="3"/>
            <rect x="34" y="18" width="64" height="64" rx="12" fill={NIGHT} opacity={down}/>
            {center("P", 66., 64., 40, if down > 0.5 { PAPER } else { TEXT }, 700)}
        </g>
        {fade(down, bold("held", 118., 70., 38, TEXT))}
        {button(477., "Draw", "M28 47l3 -10l21 -21l8 8l-21 21l-11 2M47 21l8 8M26 54h35", 1. - pan - magnify, RED)}
        {button(705., "Pan", "M42 15v42M21 36h42M35 22l7 -7l7 7M35 50l7 7l7 -7M28 29l-7 7l7 7M56 29l7 7l-7 7", pan, if restored > 0. { GREEN } else { ACCENT })}
        {button(933., "Zoom", "M54 31a16 16 0 1 1 -32 0a16 16 0 1 1 32 0M50 43l12 12M31 31h14M38 24v14", magnify, ACCENT)}
        {mono(format!("{:.0}%", 100. * scale), 1460., 67., 38, SOFT)}
        {pointer}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let (words, from, to, color) = if t < FIRST + ZOOM {
            ("Hold P to pan.", -1., FIRST + ZOOM, TEXT)
        } else if t < FIRST + DRAG {
            ("Press and release Zoom.", FIRST + ZOOM, FIRST + DRAG, TEXT)
        } else if t < CODE {
            ("P is down. Why did it draw?", FIRST + DRAG, CODE, RED)
        } else if t < SECOND {
            ("Track each press by ID.", CODE, SECOND, TEXT)
        } else if t < SECOND + RELEASE {
            ("Hold P and try Zoom again.", SECOND, SECOND + RELEASE, TEXT)
        } else {
            (
                "Pan is back. Drag to move.",
                SECOND + RELEASE,
                END + 0.4,
                GREEN,
            )
        };
        let words = caption(f, ctx, &[(words, from, color)], to);
        let open = go(f, CODE - 0.2);
        let reset = show(f, CODE);
        let before = if reset < 1. {
            editor(f, FIRST, false)
        } else {
            Svgr::empty()
        };
        let after = if t >= CODE {
            editor(f, SECOND, true)
        } else {
            Svgr::empty()
        };
        let code = code_card(
            f,
            [
                (
                    "const held = reatomPressed<'Pan' | 'Zoom'>('held')",
                    LINES[0],
                ),
                ("held.press('KeyP', 'Pan'); held.press(1, 'Zoom')", LINES[1]),
                ("held.release(1); held()[0] ?? 'Draw' // 'Pan'", LINES[2]),
            ],
            0,
            &[(1, SECOND), (1, SECOND + ZOOM), (2, SECOND + RELEASE)],
        );
        svgr!(<g>
            <defs>
                <clipPath id="canvas"><rect x="20" y="108" width="1580" height="392" rx="12"/></clipPath>
                <linearGradient id="sky" x1="0" x2="0" y1="0" y2="0.57">
                    <stop offset="0" stop-color="#728acf"/>
                    <stop offset="0.65" stop-color="#ffc0a1"/>
                    <stop offset="1" stop-color="#ffdb9c"/>
                </linearGradient>
            </defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(1. - reset, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomPressed")}
        </g>)
    }
}
