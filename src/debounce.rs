//! An old save lands after a newer one, so the server keeps the wrong gate.
use super::*;
use cues::debounce::*;
use ui::*;

const NOTE: &str = "Gate 14";
/// Seconds on the way. The save of "Gate 1" is slow.
const TRAVEL: [f32; 7] = [
    0.65,
    0.65,
    0.65,
    0.65,
    0.65,
    LATE - TYPING - 5. * 0.25,
    0.65,
];

#[derive(Debug)]
pub struct Story;

fn stage<'a>(
    letters: usize,
    stored: &str,
    state: &'static str,
    wait: f32,
    packets: Vec<Svgr<'a>>,
) -> Svgr<'a> {
    let caret = 44. + letters as f32 * 48.;
    svgr!(<g>
        <path d="M600 262H1020" stroke={HAIR} stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/>
        {card(600., 400., "#ffffff", HAIR)}
        {text("Your note", 44., 74., 36, SOFT)}
        {mono(&NOTE[..letters], 44., 262., 80, TEXT)}
        <rect x={caret + 4.} y="190" width="5" height="92" fill={ACCENT}/>
        <rect x="44" y="318" width="512" height="14" rx="7" fill="#e4e5f2" opacity={if wait > 0. { 1. } else { 0. }}/>
        <rect x="44" y="318" width={0.5 + 511.5 * wait} height="14" rx="7" fill={ACCENT} opacity={if wait > 0. { 1. } else { 0. }}/>
        {packets}
        {at(1020., 0., svgr!(<g>
            {card(600., 400., "#ffffff", state)}
            <rect x="2" y="2" width="596" height="396" rx="20" fill="none" stroke={state} stroke-width="6"/>
            {text("On the server", 44., 74., 36, SOFT)}
            {mono(stored, 44., 262., 80, if state == HAIR { TEXT } else { state })}
        </g>))}
    </g>)
}

/// A save on its way from the note to the server.
fn packet<'a>(p: f32, i: usize, label: &str, color: &'static str) -> Svgr<'a> {
    if !(0. ..1.).contains(&p) {
        return Svgr::empty();
    }
    let w = label.len() as f32 * 20.4 + 40.;
    let edge = (p.min(1. - p) * 8.).min(1.);
    // Each save has its own lane, so a newer one can pass an older one.
    let lane = [0., 1., 2., 3., 0., 4., 1.][i] * 78.;
    fade(
        edge,
        at(
            mix(560., 1060. - w, p),
            6. + lane,
            svgr!(<g>
        <rect width={w} height="66" rx="33" fill={color}/>
        {mono(label, 20., 44., 34, "#ffffff")}
    </g>),
        ),
    )
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < LATE - 0.8 {
            caption(f, ctx, &[("Each letter is a save.", -1., TEXT)], LATE - 0.8)
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[("An old save lands last.", LATE - 0.8, RED)],
                CODE,
            )
        } else if t < TYPING_2 {
            caption(f, ctx, &[("Save when typing stops.", CODE, TEXT)], TYPING_2)
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Seven letters,", TYPING_2, TEXT),
                    ("one save.", SAVE, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            let mut stored = String::new();
            let mut newest = -1.;
            let mut packets = vec![];
            for (i, travel) in TRAVEL.iter().enumerate() {
                let sent = TYPING + i as f32 * 0.25;
                let label = &NOTE[..i + 1];
                if t >= sent + travel && sent + travel > newest {
                    newest = sent + travel;
                    stored = label.into();
                }
                packets.push(packet(
                    (t - sent) / travel,
                    i,
                    label,
                    if i == 5 { RED } else { ACCENT },
                ));
            }
            let state = if t >= LATE { RED } else { HAIR };
            stage(typed(f, TYPING, 0.25, 7), &stored, state, 0., packets)
        } else {
            Svgr::empty()
        };
        let picture = if t < CODE {
            Svgr::empty()
        } else {
            let letters = typed(f, TYPING_2, 0.25, 7);
            let last = TYPING_2 + 6. * 0.25;
            let wait = if letters == 7 && t < SAVE {
                (t - last) / (SAVE - last)
            } else {
                0.
            };
            let one = packet((t - SAVE) / (SAVED - SAVE), 2, NOTE, GREEN);
            let done = t >= SAVED;
            stage(
                letters,
                if done { NOTE } else { "" },
                if done { GREEN } else { HAIR },
                wait.clamp(0., 1.),
                vec![one],
            )
        };
        let code = snippet(
            f,
            [
                "const save = action(putNote, 'save')",
                "  .extend(withAsync(), withDebounce(500))",
                "save.schedule(text)",
            ],
            EXTEND,
            CALL,
            &[SAVE],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(380., 570., open), svgr!(<g>{picture}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withDebounce")}</g>)
    }
}
