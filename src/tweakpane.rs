//! A jump height is found by edits and reloads, then with a slider.
use super::*;
use cues::tweakpane::*;
use ui::*;

const GROUND: f32 = 450.;
const BOX: f32 = 150.;
/// The lamp hangs so low that the ball can rise by this much.
const ROOM: f32 = 240.;
const TRIES: [f32; 3] = [120., 300., 160.];
/// Seconds that the ball rolls before the jump, and seconds in the air.
const ROLL: f32 = 0.3;
const AIR: f32 = 0.6;

#[derive(Debug)]
pub struct Story;

fn arc(height: f32, u: f32) -> f32 {
    4. * height * u * (1. - u)
}
/// The part of the jump at which the ball hits something, if it does.
fn hit(height: f32) -> Option<f32> {
    // The ball touches the box when its middle is 80 px before the middle of the box.
    let edge = 155. / 470.;
    if arc(height, edge) < BOX {
        Some(edge)
    } else if height > ROOM {
        Some((1. - (1. - ROOM / height).sqrt()) / 2.)
    } else {
        None
    }
}
/// The place of the ball, seen from the middle of the box on the ground.
fn ball(t: f32, height: f32) -> (f32, f32) {
    let u = (t - ROLL) / AIR;
    if let Some(stop) = hit(height).filter(|stop| u > *stop) {
        let fall = ((u - stop) * AIR / 0.32).min(1.);
        let from = -235. + 470. * stop;
        return (from - 70. * fall, arc(height, stop) * (1. - fall * fall));
    }
    if u < 0. {
        (-475. + 240. * (t / ROLL).max(0.), 0.)
    } else if u < 1. {
        (-235. + 470. * u, arc(height, u))
    } else {
        ((235. + 240. * (u - 1.) * AIR / 0.35).min(475.), 0.)
    }
}
/// The game. `middle` is the place of the box in a window that is `w` wide.
fn game<'a>(
    w: f32,
    middle: f32,
    t: f32,
    height: f32,
    seen: f32,
    won: f32,
    path: Option<f32>,
) -> Svgr<'a> {
    let (x, y) = ball(t, height);
    let struck = hit(height).is_some_and(|stop| t > ROLL + stop * AIR);
    let low = struck && height < ROOM;
    let high = struck && height > ROOM;
    let trail = path.map_or(Svgr::empty(), |h| {
        svgr!(<path d={format!("M-235 -30Q0 {} 235 -30", -30. - 2. * h)} fill="none" stroke={ACCENT} stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>)
    });
    svgr!(<g>{window(w, 520., "Game")}
        <path d={format!("M2 {GROUND}H{}V498Q{} 518 {} 518H22Q2 518 2 498Z", w - 2., w - 2., w - 22.)} fill="#e4e5f2"/>
        <path d={format!("M2 {GROUND}H{}", w - 2.)} stroke={TEXT} stroke-width="5"/>
        <g transform={Transform::translate(middle, GROUND)}>
            <path d="M0 -376V-338" stroke={TEXT} stroke-width="5"/>
            <path d="M-46 -338H46L100 -300H-100Z" fill={if high { RED } else { GOLD }} stroke={TEXT} stroke-width="5" stroke-linejoin="round"/>
            <rect x="-50" y={-BOX} width="100" height={BOX} fill={if low { RED } else { "#e0a458" }} stroke={TEXT} stroke-width="5"/>
            <path d="M-50 -150L50 0M50 -150L-50 0" stroke={TEXT} stroke-width="4" opacity="0.5"/>
            <path d="M430 0V-150" stroke={TEXT} stroke-width="6" stroke-linecap="round"/><path d="M430 -150L350 -122L430 -94Z" fill={GREEN}/>
            {tick(390., -200., 70., won, GREEN)}
            {trail}
            <g opacity={seen} transform={format!("translate({x} {}) rotate({})", -y - 30., x * 1.9)}>
                <circle r="30" fill={ACCENT} stroke={TEXT} stroke-width="5"/><path d="M-30 0Q0 -16 30 0" fill="none" stroke="#ffffff" stroke-width="5"/>
            </g>
        </g>
    </g>)
}

fn before<'a>(f: &Frame) -> Svgr<'a> {
    let t = f.seconds();
    let saves = EDITS.map(|e| e + 0.5);
    let run = saves.iter().filter(|s| t >= **s).count();
    let mut value = format!("{}", TRIES[run]);
    for (i, edit) in EDITS.into_iter().enumerate() {
        if (edit..edit + 0.5).contains(&t) {
            value = format!("{}", TRIES[i + 1])[..typed(f, edit, 0.125, 3)].into();
        }
    }
    let caret = 44. + (13 + value.len()) as f32 * 22.8;
    let editing = EDITS.iter().any(|e| (e - 0.25..e + 0.5).contains(&t));
    let saved: f32 = saves
        .iter()
        .map(|s| show(f, *s) * (1. - show(f, s + 1.)))
        .sum();
    // The page is empty for a moment after each save.
    let blank: f32 = saves
        .iter()
        .map(|s| show(f, *s) * (1. - show(f, s + 0.3)))
        .sum();
    svgr!(<g>
        {card(480., 520., NIGHT, NIGHT)}
        {text("game.ts", 44., 62., 34, "#a9aac4")}
        <path d="M1 92H479" stroke="#35354c" stroke-width="3"/>
        <rect x="24" y="132" width="432" height="64" rx="10" fill="#6563a3" opacity={if editing { 0.42 } else { 0. }}/>
        {ts("const jump = ", 44., 178., 38)}{mono(value, 44. + 13. * 22.8, 178., 38, GOLD)}
        <rect x={caret} y="146" width="4" height="40" fill={PAPER} opacity={if editing { 1. } else { 0. }}/>
        {fade(saved, svgr!(<g>{tick(62., 462., 34., saved, MINT)}{text("Saved", 94., 474., 34, MINT)}</g>))}
        {at(560., 0., svgr!(<g>
            {game(1060., 530., t - RUNS[run], TRIES[run], 1., 0., None)}
            <rect x="3" y="74" width="1054" height="443" rx="18" fill="#ffffff" opacity={blank}/>
        </g>))}
    </g>)
}
fn after<'a>(f: &Frame) -> Svgr<'a> {
    let t = f.seconds();
    let value = |now: f32| {
        // The same ease as the slider, for the value at an earlier time.
        let p = ((now - DRAG) / 1.5).clamp(0., 1.);
        120. + 80. * p * p * (3. - 2. * p)
    };
    let now = value(t);
    let start = LOOPS
        .into_iter()
        .rev()
        .find(|l| t >= *l)
        .unwrap_or(LOOPS[0]);
    let run = t - start;
    let seen = if t < LOOPS[0] {
        1.
    } else {
        (run / 0.1).min((1.25 - run) / 0.12).clamp(0., 1.)
    };
    let knob = 208. + 216. * now / 400.;
    let shift = 216. * (now - 120.) / 400.;
    let panel = show(f, CALL + 0.9);
    let hold = DRAG - 0.6;
    svgr!(<g>
        {game(1620., 560., run, value(start), seen, spring(f, PASS), Some(now))}
        {fade(panel, at(1010., 92. - 24. * (1. - panel), svgr!(<g>
            <rect y="8" width="586" height="136" rx="14" fill="#151134" opacity="0.14"/>
            <rect width="586" height="136" rx="14" fill="#28292e"/>
            <path d="M0 58V14Q0 0 14 0H572Q586 0 586 14V58Z" fill="#37383d"/>
            <text x="293" y="40" text-anchor="middle" font-family={MONO} font-weight="500" font-size="30" fill="#bbbcc4">"Game"</text>
            {mono("jump", 24., 107., 30, "#9a9ba4")}
            <rect x="208" y="95" width="216" height="5" rx="2.500" fill="#3c3d42"/><rect x="208" y="95" width={knob - 208.} height="5" rx="2.500" fill="#bbbcc4"/>
            <rect x={knob - 14.} y="83" width="28" height="28" rx="5" fill="#bbbcc4"/>
            <rect x="446" y="74" width="122" height="46" rx="5" fill="#37383d"/>{mono(format!("{now:.2}"), 456., 107., 29, "#bbbcc4")}
            {at(shift, 0., cursor(f, &[(-9., 420., 330.), (hold, 276., 100.)], &[DRAG]))}
        </g>)))}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < EDITS[0] - 0.1 {
            caption(
                f,
                ctx,
                &[("How high must it jump?", -1., TEXT)],
                EDITS[0] - 0.1,
            )
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[
                    ("Edit, save, reload.", EDITS[0] - 0.1, TEXT),
                    ("And again.", EDITS[1], RED),
                ],
                CODE,
            )
        } else if t < LOOPS[0] {
            caption(
                f,
                ctx,
                &[("Put the atom on a slider.", CODE, TEXT)],
                LOOPS[0],
            )
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Slide it while it runs.", LOOPS[0], TEXT),
                    ("200 fits.", PASS - 0.1, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let first = if old > 0. { before(f) } else { Svgr::empty() };
        let second = if t < CODE { Svgr::empty() } else { after(f) };
        let code = snippet(
            f,
            [
                "const jump = atom(120, 'jump')",
                "  .extend(withBinding({ label: 'jump', min: 0, max: 400 },",
                "    reatomPane({ name: 'game', title: 'Game' })))",
            ],
            EXTEND,
            CALL,
            &[],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{second}{fade(old, first)}</g>))}
            {finish(f, END, "npx jsrepo add tweakpane")}</g>)
    }
}
