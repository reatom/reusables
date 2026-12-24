//! A note for a flight meal is lost, because nobody pressed Save.
use super::*;
use cues::autosave::*;
use ui::*;

const NOTE: &str = "No nuts";
/// Seconds between the letters.
const GAP: f32 = 0.125;

#[derive(Debug)]
pub struct Story;

/// Two halves of a shell.
fn nut<'a>(x: f32, y: f32, turn: f32) -> Svgr<'a> {
    svgr!(<g transform={format!("translate({x} {y}) rotate({turn})")} stroke="#7a4a1c" stroke-width="4">
        <path d="M-30 0C-30 -20 -10 -20 0 -11C10 -20 32 -20 32 0S10 20 0 11C-10 20 -30 20 -30 0Z" fill="#d9964a"/>
        <path d="M-17 -4V5M-8 -2V4M14 -5V5M22 -3V4" stroke-width="3" stroke-linecap="round"/></g>)
}
/// The tray with the meal. `nuts` puts nuts on the plate.
fn tray<'a>(nuts: bool, mark: f32) -> Svgr<'a> {
    let leaves: Vec<_> = [
        (-70., -40., 20.),
        (-20., -78., 80.),
        (52., -62., 140.),
        (84., 4., 200.),
        (44., 66., 250.),
        (-30., 72., 300.),
        (-86., 24., 350.),
        (0., 0., 45.),
    ]
    .into_iter()
    .map(|(x, y, a)| {
        svgr!(<g transform={format!("translate({x} {y}) rotate({a})")}>
            <path d="M-46 0Q0 -44 46 0Q0 44 -46 0Z" fill="#7fc489" stroke="#2f7d4b" stroke-width="4"/><path d="M-36 0H34" stroke="#2f7d4b" stroke-width="3"/></g>)
    })
    .collect();
    let slices: Vec<_> = [(-48., 8.), (24., -34.), (30., 34.)]
        .into_iter()
        .map(|(x, y)| svgr!(<g transform={Transform::translate(x, y)}><circle r="25" fill="#e8604c" stroke="#a83425" stroke-width="4"/><path d="M-13 0H13M0 -13V13" stroke="#ffd0c4" stroke-width="5" stroke-linecap="round"/></g>))
        .collect();
    let shells: Vec<_> = [
        (-16., -44., 30.),
        (68., -14., -40.),
        (-6., 40., 10.),
        (-88., -8., 70.),
        (74., 48., 15.),
        (-50., 62., -25.),
    ]
    .into_iter()
    .filter(|_| nuts)
    .map(|(x, y, a)| nut(x, y, a))
    .collect();
    svgr!(<g>{card(780., 400., "#c9cae0", "#b9bbd6")}
        <rect x="22" y="22" width="736" height="356" rx="16" fill="#e4e5f2"/>
        <g transform="translate(330 200)">
            <circle r="162" fill="#ffffff" stroke="#b9bbd6" stroke-width="4"/><circle r="130" fill="#fbfbfe" stroke={HAIR} stroke-width="3"/>
            {leaves}{slices}{shells}
            <circle r="172" fill="none" stroke={if nuts { RED } else { GREEN }} stroke-width="9" opacity={mark}/>
        </g>
        <path d="M96 70V150M80 70V122Q80 150 96 150T112 122V70M96 150V330" stroke="#8c8da8" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="638" cy="128" r="70" fill="#ffffff" stroke="#b9bbd6" stroke-width="4"/><circle cx="638" cy="128" r="52" fill={SKY}/>
        <rect x="560" y="250" width="156" height="92" rx="14" fill="#ffffff" stroke="#b9bbd6" stroke-width="4"/>
        {bold("14C", 598., 310., 42, TEXT)}
    </g>)
}
/// The page of the flight and the order in the kitchen. `saved` is when the
/// form sends the note by itself.
fn stage<'a>(f: &Frame, [typing, close, meal]: [f32; 3], saved: Option<f32>) -> Svgr<'a> {
    let t = f.seconds();
    let n = typed(f, typing, GAP, NOTE.len());
    let last = typing + GAP * (NOTE.len() - 1) as f32;
    let widths = [0., 30., 56., 67., 93., 119., 135., 158.];
    let gone = show(f, close);
    let here = go(f, meal);
    let sent = saved.map_or(0., |at| show(f, at));
    let mark = show(f, meal + 0.5);
    let blink = if t < close { 1. } else { 0. };
    // The time without changes, from 0 to half a second.
    let wait = ((t - last) / 0.5).clamp(0., 1.);
    let bottom = if saved.is_some() {
        svgr!(<g opacity={show(f, typing)}>
            <rect x="40" y="432" width="300" height="10" rx="5" fill="#e4e5f2"/>
            <rect x="40" y="432" width={0.5 + 299.5 * wait} height="10" rx="5" fill={if sent > 0. { GREEN } else { ACCENT }}/>
            {fade(sent, svgr!(<g>{bold("Saved", 420., 450., 38, GREEN)}{tick(386., 437., 34., sent, GREEN)}</g>))}</g>)
    } else {
        svgr!(<g><rect x="40" y="398" width="200" height="78" rx="16" fill={ACCENT}/>
            <text x="140" y="450" text-anchor="middle" font-family="Inter" font-weight="700" font-size="38" fill="#ffffff">"Save"</text>
            <rect x="29" y="387" width="222" height="100" rx="24" fill="none" stroke={RED} stroke-width="6" opacity={show(f, close - 0.4)}/></g>)
    };
    let page = svgr!(<g>
        {window(780., 520., "Flight to Lisbon")}
        {cross(738., 37., 13., TEXT)}
        {text("Seat", 40., 128., 34, SOFT)}{bold("14C", 150., 129., 38, TEXT)}
        {text("Meal", 40., 186., 34, SOFT)}{bold("Salad", 150., 187., 38, TEXT)}
        {text("Note for the kitchen", 40., 256., 34, SOFT)}
        <rect x="40" y="276" width="700" height="86" rx="14" fill="#ffffff" stroke={ACCENT} stroke-width="5"/>
        {text(&NOTE[..n], 66., 334., 44, TEXT)}
        <rect x={69. + widths[n]} y="295" width="4" height="48" fill={ACCENT} opacity={blink}/>
        {bottom}
    </g>);
    let note = if saved.is_some() { sent } else { 0. };
    let lost = if saved.is_none() { mark } else { 0. };
    let order = svgr!(<g>
        <path d="M0 0H700V492L665 520L630 492L595 520L560 492L525 520L490 492L455 520L420 492L385 520L350 492L315 520L280 492L245 520L210 492L175 520L140 492L105 520L70 492L35 520L0 492Z" fill="#ffffff" stroke={HAIR} stroke-width="3"/>
        {bold("Kitchen", 44., 84., 50, TEXT)}
        <path d="M44 116H656" stroke={HAIR} stroke-width="4" stroke-dasharray="14 10"/>
        {text("Seat", 44., 190., 40, SOFT)}{bold("14C", 220., 190., 44, TEXT)}
        {text("Meal", 44., 270., 40, SOFT)}{bold("Salad", 220., 270., 44, TEXT)}
        {text("Note", 44., 350., 40, SOFT)}
        {fade(1. - note, svgr!(<path d="M222 337H262" stroke="#8c8da8" stroke-width="6" stroke-linecap="round"/>))}
        {fade(note, at(40. * (1. - note), 0., bold(NOTE, 220., 350., 44, GREEN)))}
        <rect x="196" y="296" width="240" height="78" rx="14" fill="none" stroke={RED} stroke-width="6" opacity={lost}/>
    </g>);
    let pointer = cursor(
        f,
        &[(typing - 9., 520., 470.), (close - 0.65, 738., 40.)],
        &[close],
    );
    svgr!(<g>
        {at(920., 0., order)}
        {fade(1. - gone, zoom(738., 37., 1. - 0.12 * gone, page))}
        {fade(here * 2., at(-120. * (1. - here), 60., tray(saved.is_none(), mark)))}
        {fade(1. - show(f, meal), pointer)}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let (words, from, leave, color) = if t < FIRST[1] - 0.4 {
            ("A note for the flight meal.", -1., FIRST[1] - 0.4, TEXT)
        } else if t < FIRST[2] + 0.4 {
            ("Nobody pressed Save.", FIRST[1] - 0.4, FIRST[2] + 0.4, RED)
        } else if t < CODE {
            ("The meal has nuts.", FIRST[2] + 0.4, CODE, RED)
        } else if t < SECOND[0] - 0.1 {
            ("Save when the typing stops.", CODE, SECOND[0] - 0.1, TEXT)
        } else if t < SAVED {
            (
                "The same note without a button.",
                SECOND[0] - 0.1,
                SAVED,
                TEXT,
            )
        } else if t < SECOND[2] + 0.4 {
            ("The form saves itself.", SAVED, SECOND[2] + 0.4, GREEN)
        } else {
            ("The meal has no nuts.", SECOND[2] + 0.4, END + 0.4, GREEN)
        };
        let words = caption(f, ctx, &[(words, from, color)], leave);
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, FIRST, None)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, SECOND, Some(SAVED))
        };
        let code = snippet(
            f,
            [
                "const meal = reatomForm({ note: '' }, { onSubmit: save })",
                "  .extend(withFormAutoSubmit({ debounceMs: 500 }))",
                "meal.waitAutoSubmit()",
            ],
            EXTEND,
            CALL,
            &[SAVE],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withFormAutoSubmit")}</g>)
    }
}
