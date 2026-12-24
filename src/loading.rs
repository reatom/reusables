//! A spinner flashes at each fast request.
use super::*;
use cues::loading::*;
use ui::*;

/// Sender, subject, color, and the lengths of the lines of text.
const MAILS: [(&str, &str, &str, [f32; 4]); 4] = [
    (
        "Ana",
        "Dinner on Friday",
        "#d9536a",
        [780., 700., 810., 420.],
    ),
    (
        "Oleg",
        "Photos of the lake",
        "#3a9b77",
        [690., 800., 560., 0.],
    ),
    (
        "Priya",
        "Your parcel is here",
        "#e0a458",
        [810., 740., 780., 620.],
    ),
    ("Tom", "Concert tickets", "#6563a3", [720., 790., 300., 0.]),
];

#[derive(Debug)]
pub struct Story;

fn mail<'a>(i: usize) -> Svgr<'a> {
    let (sender, subject, color, lines) = MAILS[i];
    let lines: Vec<_> = lines
        .into_iter()
        .enumerate()
        .filter(|(_, w)| *w > 0.)
        .map(|(i, w)| svgr!(<rect x="640" y={236. + 52. * i as f32} width={w} height="20" rx="10" fill="#d4d5e7"/>))
        .collect();
    svgr!(<g><circle cx="684" cy="138" r="44" fill={color}/>
        <text x="684" y="153" text-anchor="middle" font-family="Inter" font-weight="700" font-size="42" fill="#ffffff">{&sender[..1]}</text>
        {bold(subject, 756., 132., 46, TEXT)}{text(sender, 756., 176., 32, SOFT)}{lines}</g>)
}
fn spinner<'a>(t: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<g transform="translate(1090 240)">
        <circle r="62" fill="none" stroke="#e4e5f2" stroke-width="16"/>
        <g transform={format!("rotate({})", t * 420.)}><path d="M0 -62A62 62 0 0 1 62 0" fill="none" stroke={color} stroke-width="16" stroke-linecap="round"/></g>
    </g>)
}
/// The mail app. `clicks` has the time of each click and the seconds of its request.
fn stage<'a>(f: &Frame, clicks: &[(f32, f32)], first: usize, smart: bool, from: f32) -> Svgr<'a> {
    let t = f.seconds();
    let color = if smart { GREEN } else { RED };
    let mut chosen = first;
    let mut shown = first;
    let mut spin = false;
    let mut marks = vec![];
    for (i, (at, length)) in clicks.iter().enumerate() {
        let next = (first + i + 1) % 4;
        // The item waits for 300 ms. A fast request ends before that.
        let begin = if smart { at + 0.3 } else { *at };
        let end = at + length;
        if t >= *at {
            chosen = next;
        }
        if t >= end {
            shown = next;
        }
        if begin < end && t >= begin {
            spin |= t < end;
            marks.push(svgr!(<rect x={812. + (begin - from) * 160.} y="452" width={(t.min(end) - begin) * 160. + 1.} height="26" rx="5" fill={color}/>));
        }
    }
    let rows: Vec<_> = (0..4)
        .map(|i| {
            at(20., 92. + 104. * i as f32, svgr!(<g>
                <rect width="540" height="94" rx="14" fill={if i == chosen { "#e4e5f2" } else { "#ffffff" }}/>
                {bold(MAILS[i].0, 24., 42., 34, TEXT)}{text(MAILS[i].1, 24., 78., 28, SOFT)}
            </g>))
        })
        .collect();
    let mut keys = vec![(from - 9., 300., 560.)];
    let mut last = 0.;
    for (i, (click, _)) in clicks.iter().enumerate() {
        let y = 150. + 104. * ((first + i + 1) % 4) as f32;
        keys.push(((click - 0.5).max(last), 440., y));
        last = click + 0.05;
    }
    let presses: Vec<f32> = clicks.iter().map(|c| c.0).collect();
    let now = ((t - from) * 160.).clamp(0., 740.);
    svgr!(<g>{window(1620., 520., "Mail")}
        <path d="M580 73V519" stroke={HAIR} stroke-width="2"/>{rows}
        {if spin { spinner(t, color) } else { mail(shown) }}
        {text("Spinner", 640., 476., 32, SOFT)}
        <rect x="812" y="462" width="750" height="6" rx="3" fill="#e4e5f2"/>{marks}
        <circle cx={812. + now} cy="465" r="9" fill={TEXT}/>
        {cursor(f, &keys, &presses)}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < FIRST[2] - 0.1 {
            caption(
                f,
                ctx,
                &[("Each mail loads fast.", -1., TEXT)],
                FIRST[2] - 0.1,
            )
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[("The spinner flashes each time.", FIRST[2] - 0.1, RED)],
                CODE,
            )
        } else if t < SECOND[0] {
            caption(
                f,
                ctx,
                &[("Wait before you show it.", CODE, TEXT)],
                SECOND[0],
            )
        } else if t < SLOW {
            caption(
                f,
                ctx,
                &[("Fast mail: no spinner.", SECOND[0], GREEN)],
                SLOW,
            )
        } else {
            caption(
                f,
                ctx,
                &[("Slow mail: one steady spinner.", SLOW, GREEN)],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, &FIRST.map(|c| (c, FAST)), 0, false, 0.)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            let mut clicks = SECOND.map(|c| (c, FAST)).to_vec();
            clicks.push((SLOW, LONG));
            stage(f, &clicks, 0, true, SECOND[0] - 0.25)
        };
        let code = snippet(
            f,
            [
                "const loading = computed(() => load.pending() > 0, 'loading')",
                "const spinner = reatomLoadingIndicator(loading)",
                "{spinner() ? <Spinner /> : <Mail />}",
            ],
            EXTEND,
            CALL,
            &[SPIN],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomLoadingIndicator")}</g>)
    }
}
