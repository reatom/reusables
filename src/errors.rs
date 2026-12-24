//! A form shows one error two times and keeps both after the name is typed.
use super::*;
use cues::errors::*;
use ui::*;

const NAME: &str = "Mia";
const EMPTY: &str = "Enter a name";
const OFFLINE: &str = "No connection. Try again.";

#[derive(Debug)]
pub struct Story;

/// The table from above. A card with the name comes when it is booked.
fn table<'a>(booked: f32) -> Svgr<'a> {
    let chairs: Vec<_> = [0., 90., 180., 270.]
        .into_iter()
        .map(|a| {
            svgr!(<g transform={format!("rotate({a})")}>
                <rect x="-46" y="-186" width="92" height="76" rx="22" fill="#b9bbd6" stroke={TEXT} stroke-width="5"/>
                <circle cy="-82" r="30" fill="#ffffff" stroke={HAIR} stroke-width="5"/></g>)
        })
        .collect();
    svgr!(<g>{chairs}
        <circle r="128" fill="#e0a458" stroke={TEXT} stroke-width="5"/>
        <g fill="#ffffff" stroke={HAIR} stroke-width="4"><circle cy="-84" r="30"/><circle cy="84" r="30"/><circle cx="84" r="30"/><circle cx="-84" r="30"/></g>
        {fade(booked * 2., svgr!(<g transform={format!("translate(0 {}) scale({})", -70. * (1. - booked), 1.3 - 0.3 * booked)}>
            <rect x="-74" y="-40" width="148" height="80" rx="12" fill="#ffffff" stroke={GREEN} stroke-width="6"/>
            <text y="15" text-anchor="middle" font-family="Inter" font-weight="700" font-size="42" fill={GREEN}>{NAME}</text></g>))}
    </g>)
}
/// Bars of the connection in the title bar.
fn signal<'a>(off: f32) -> Svgr<'a> {
    svgr!(<g transform="translate(1540 16)">
        <g fill={TEXT} opacity={1. - 0.75 * off}><rect y="26" width="10" height="14" rx="3"/><rect x="16" y="14" width="10" height="26" rx="3"/><rect x="32" width="10" height="40" rx="3"/></g>
        <g opacity={off}>{cross(21., 20., 20., RED)}</g></g>)
}
/// The form. `alert` and `inline` are the opacity of the two messages.
#[allow(clippy::too_many_arguments)]
fn stage<'a>(
    f: &Frame,
    presses: &[f32],
    typing: f32,
    alert: (&'static str, f32),
    inline: f32,
    off: f32,
    booked: f32,
    path: &[(f32, f32, f32)],
) -> Svgr<'a> {
    let t = f.seconds();
    let n = typed(f, typing, 0.2, NAME.len());
    let down: f32 = presses.iter().map(|p| press(f, *p)).sum();
    let active = t > typing - 0.35 && t < typing + 1.;
    let widths = [0., 38., 48., 71.];
    let caret = if active { 1. } else { 0. };
    let edge = if inline > 0.5 {
        RED
    } else if active {
        ACCENT
    } else {
        HAIR
    };
    let clicks: Vec<f32> = presses.iter().copied().chain([typing - 0.35]).collect();
    svgr!(<g>{window(1620., 520., "Book a table")}{signal(off)}
        {fade(alert.1, svgr!(<g><rect x="40" y="94" width="1000" height="76" rx="14" fill="#fbe3e7" stroke={RED} stroke-width="4"/>
            <circle cx="82" cy="132" r="19" fill={RED}/><rect x="79" y="120" width="6" height="15" rx="3" fill="#ffffff"/><circle cx="82" cy="142" r="3.500" fill="#ffffff"/>
            {bold(alert.0, 118., 146., 38, RED)}</g>))}
        {text("Name", 40., 216., 32, SOFT)}
        <rect x="40" y="232" width="1000" height="82" rx="14" fill="#ffffff" stroke={edge} stroke-width={if edge == HAIR { 3. } else { 6. }}/>
        {text(&NAME[..n], 66., 288., 42, TEXT)}
        <rect x={68. + widths[n]} y="250" width="4" height="46" fill={ACCENT} opacity={caret}/>
        {fade(inline, text(EMPTY, 40., 356., 36, RED))}
        {text("Guests", 40., 414., 32, SOFT)}{bold("4", 160., 415., 38, TEXT)}
        {text("Friday", 40., 470., 32, SOFT)}{bold("19:00", 160., 471., 38, TEXT)}
        <g transform={format!("translate(860 442) scale({})", 1. - 0.04 * down)}>
            <rect x="-180" y="-45" width="360" height="90" rx="18" fill={if booked > 0.5 { GREEN } else { ACCENT }}/>
            <rect x="-180" y="-45" width="360" height="90" rx="18" fill={NIGHT} opacity={0.35 * down}/>
            <text y="15" text-anchor="middle" font-family="Inter" font-weight="700" font-size="42" fill="#ffffff">{if booked > 0.5 { "Booked" } else { "Book" }}</text>
        </g>
        <path d="M1100 73V519" stroke={HAIR} stroke-width="2"/>
        {at(1360., 296., table(booked))}
        {cursor(f, path, &clicks)}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let (words, from, leave, color) = if t < BOOK + 0.3 {
            ("The name is empty.", -1., BOOK + 0.3, TEXT)
        } else if t < TYPING - 0.2 {
            ("The error shows two times.", BOOK + 0.3, TYPING - 0.2, RED)
        } else if t < STALE {
            ("Type the name.", TYPING - 0.2, STALE, TEXT)
        } else if t < CODE {
            ("Both errors stay.", STALE, CODE, RED)
        } else if t < BOOK_2 {
            ("Keep the error at its field.", CODE, BOOK_2, TEXT)
        } else if t < TYPING_2 - 0.2 {
            ("The error shows one time.", BOOK_2, TYPING_2 - 0.2, GREEN)
        } else if t < LOST {
            ("Type the name: no error.", TYPING_2 - 0.2, LOST, GREEN)
        } else if t < BOOK_4 + 0.1 {
            ("The alert is for other faults.", LOST, BOOK_4 + 0.1, TEXT)
        } else {
            ("Booked.", BOOK_4 + 0.1, END + 0.4, GREEN)
        };
        let words = caption(f, ctx, &[(words, from, color)], leave);
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            let failed = show(f, BOOK);
            stage(
                f,
                &[BOOK],
                TYPING,
                (EMPTY, failed),
                failed,
                0.,
                0.,
                &[
                    (-9., 1010., 380.),
                    (0.05, 880., 455.),
                    (TYPING - 1., 420., 285.),
                    (TYPING, 560., 400.),
                ],
            )
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(
                f,
                &[BOOK_2, BOOK_3, BOOK_4],
                TYPING_2,
                (OFFLINE, show(f, BOOK_3 + 0.1) * (1. - show(f, BOOK_4))),
                show(f, BOOK_2) * (1. - show(f, TYPING_2)),
                show(f, LOST) * (1. - show(f, BACK)),
                spring(f, BOOK_4 + 0.1),
                &[
                    (0., 1010., 380.),
                    (BOOK_2 - 0.65, 880., 455.),
                    (TYPING_2 - 0.9, 420., 285.),
                    (BOOK_3 - 0.6, 880., 455.),
                ],
            )
        };
        let code = snippet(
            f,
            [
                "const form = bookingForm.extend(withFormErrorDisplay())",
                "<p role='alert'>{form.alertMessage()}</p>",
                "<small>{visibleFieldError(name)}</small>",
            ],
            EXTEND,
            CALL,
            &[BOOK_2],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withFormErrorDisplay")}</g>)
    }
}
