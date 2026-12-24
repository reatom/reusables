//! A tea timer that counts ticks stops while the laptop sleeps.
use super::*;
use cues::timer::*;
use ui::*;

/// Seconds that the tea needs, and seconds that the laptop sleeps.
const TEA: f32 = 240.;
const SLEEP: f32 = 180.;

#[derive(Debug)]
pub struct Story;

fn minutes(seconds: f32) -> String {
    let s = seconds.max(0.).ceil() as u32;
    format!("{}:{:02}", s / 60, s % 60)
}
fn clock<'a>(seconds: f32) -> Svgr<'a> {
    let marks: Vec<_> = (0..12)
        .map(|i| svgr!(<rect x="-4" y="-136" width="8" height="22" rx="4" fill="#b9bbd6" transform={format!("rotate({})", i * 30)}/>))
        .collect();
    let hand = |turn: f32, length: f32, width: f32, color: &'static str| svgr!(<g transform={format!("rotate({turn})")}><rect x={-width / 2.} y={-length} width={width} height={length + 18.} rx={width / 2.} fill={color}/></g>);
    svgr!(<g><circle cy="8" r="156" fill="#151134" opacity="0.08"/>
        <circle r="154" fill="#ffffff" stroke={TEXT} stroke-width="8"/>{marks}
        {hand(240. + seconds / 120., 74., 13., TEXT)}{hand(seconds / 10., 108., 10., TEXT)}
        {hand(seconds * 6., 118., 5., RED)}<circle r="11" fill={RED}/>
    </g>)
}
/// A glass of tea. It gets darker with the real time.
fn cup<'a>(brewed: f32, out: f32) -> Svgr<'a> {
    let lift = -190. * out;
    svgr!(<g stroke-linejoin="round" stroke-linecap="round">
        <path d="M250 130H290Q340 130 340 190T290 250H240" fill="none" stroke={TEXT} stroke-width="8"/>
        <path d="M0 60H260L236 320Q234 340 214 340H46Q26 340 24 320Z" fill="#ffffff"/>
        <path d="M5 110H255L236 316Q234 336 214 336H46Q26 336 24 316Z" fill="#f6d58c"/>
        <path d="M5 110H255L236 316Q234 336 214 336H46Q26 336 24 316Z" fill="#a4501c" opacity={brewed.min(1.)}/>
        <g transform={Transform::translate(0., lift)}>
            <path d="M130 170V40Q130 20 160 20H196" fill="none" stroke={TEXT} stroke-width="4"/>
            <path d="M92 196L112 170H148L168 196V270H92Z" fill="#fff6e0" stroke={TEXT} stroke-width="4" opacity="0.92"/>
            <rect x="196" y="0" width="58" height="50" rx="6" fill={GREEN}/>
        </g>
        <path d="M0 60H260L236 320Q234 340 214 340H46Q26 340 24 320Z" fill="none" stroke={TEXT} stroke-width="8"/>
    </g>)
}
/// `real` tells if the timer reads the clock. Without it, it counts ticks.
fn stage<'a>(f: &Frame, [start, close, open]: [f32; 3], real: bool) -> Svgr<'a> {
    let t = f.seconds();
    let away = ((t - close - 0.5) / (open - close - 0.6)).clamp(0., 1.);
    let awake = (t.min(close) - start).max(0.) + (t - open).max(0.);
    let mut passed = (t - start).max(0.) + SLEEP * away;
    if real && t > RUN {
        // The last minute goes fast.
        let left = TEA - (RUN - start) - SLEEP;
        let p = ((t - RUN) / (READY - RUN)).min(1.);
        passed = RUN - start + SLEEP + left * p;
    }
    let left = TEA - if real { passed } else { awake };
    let ready = if real { show(f, READY) } else { 0. };
    let wrong = if real { 0. } else { show(f, open + 0.5) };
    let running = show(f, start);
    let shut = go(f, close) - go(f, open);
    let lid = 1. - 0.965 * shut;
    let color = if ready > 0.5 {
        GREEN
    } else if wrong > 0.5 {
        RED
    } else {
        TEXT
    };
    let pointer = fade(
        1. - show(f, start + 0.6),
        cursor(
            f,
            &[(start - 9., 640., 420.), (start - 0.6, 452., 352.)],
            &[start],
        ),
    );
    svgr!(<g>
        <ellipse cx="440" cy="496" rx="450" ry="16" fill="#151134" opacity="0.08"/>
        <g transform={format!("translate(0 446) scale(1 {lid})")}>
            <rect x="70" y="-446" width="740" height="446" rx="26" fill={NIGHT}/>
            <rect x="92" y="-424" width="696" height="402" rx="10" fill="#ffffff"/>
            {text("Tea", 128., -362., 40, SOFT)}
            <text x="440" y="-196" text-anchor="middle" font-family={MONO} font-weight="500" font-size="168" fill={color}>{minutes(left)}</text>
            <rect x="128" y="-150" width="624" height="14" rx="7" fill="#e4e5f2"/>
            <rect x="128" y="-150" width={0.5 + 623.5 * (1. - left / TEA).clamp(0., 1.)} height="14" rx="7" fill={if color == TEXT { ACCENT } else { color }}/>
            {fade(1. - running, svgr!(<g><rect x="330" y="-116" width="220" height="74" rx="16" fill={ACCENT}/>{bold("Start", 392., -66., 38, "#ffffff")}</g>))}
            {fade(ready, svgr!(<g>{tick(352., -78., 44., ready, GREEN)}{bold("Ready", 388., -64., 42, GREEN)}</g>))}
            <rect x="70" y="-446" width="740" height="446" rx="26" fill={NIGHT} opacity={shut}/>
        </g>
        <path d="M0 446H880L852 478Q844 488 828 488H52Q36 488 28 478Z" fill="#b9bbd6"/>
        <path d="M370 446H510L500 460H380Z" fill="#8f91b5"/>
        {at(1090., 172., clock(passed))}
        <text x="1090" y="430" text-anchor="middle" font-family={MONO} font-weight="500" font-size="72" fill={TEXT}>{format!("8:{:02}", (passed / 60.) as u32)}</text>
        {at(1300., 150., cup(passed / TEA, go(f, if real { READY } else { 99. })))}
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
        let words = if t < FIRST[1] {
            caption(f, ctx, &[("Four minutes for tea.", -1., TEXT)], FIRST[1])
        } else if t < FIRST[2] + 0.2 {
            caption(
                f,
                ctx,
                &[("The laptop sleeps for three.", FIRST[1], TEXT)],
                FIRST[2] + 0.2,
            )
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[("The timer slept too.", FIRST[2] + 0.2, RED)],
                CODE,
            )
        } else if t < SECOND[1] {
            caption(
                f,
                ctx,
                &[("Read the clock, not ticks.", CODE, TEXT)],
                SECOND[1],
            )
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Three minutes later,", SECOND[1], TEXT),
                    ("one left.", SECOND[2] + 0.2, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, FIRST, false)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, SECOND, true)
        };
        let code = snippet(
            f,
            [
                "import { reatomTimer } from './reatom/reatom-timer'",
                "const tea = reatomTimer('tea')",
                "tea.start(4 * 60_000)",
            ],
            EXTEND,
            CALL,
            &[SECOND[0]],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(350., 522., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomTimer")}</g>)
    }
}
