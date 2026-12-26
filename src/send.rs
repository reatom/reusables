//! A message goes to the wrong chat. An undo after the request is too late.
use super::*;
use cues::send::*;
use ui::*;

const DRAFT: &str = "Love you";
/// Name, skin and hair. The last one is not in the team.
const PEOPLE: [(&str, &str, &str); 5] = [
    ("Boss", "#f3c9a5", "#8c8da8"),
    ("Leo", "#c98d5f", "#2b2f59"),
    ("Ana", "#f6d7bd", "#b5482f"),
    ("Tom", "#8f5f3d", "#171721"),
    ("Mia", "#f3c9a5", "#5b3a1e"),
];

#[derive(Debug)]
pub struct Story;

fn heart<'a>(x: f32, y: f32, size: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<path transform={format!("translate({x} {y}) scale({size})")} d="M0 10C-22 -4 -14 -20 -5 -17Q0 -15 0 -10Q0 -15 5 -17C14 -20 22 -4 0 10Z" fill={color}/>)
}
fn place(i: usize) -> f32 {
    850. + if i == 4 { 640. } else { 150. * i as f32 }
}
/// A person with a phone. `got` and `gone` go from 0 to 1.
fn person<'a>(i: usize, got: f32, gone: f32) -> Svgr<'a> {
    let (name, skin, hair) = PEOPLE[i];
    let friend = i == 4;
    let mood = match (got > 0.3, friend) {
        (false, _) => Mood::Calm,
        (true, true) => Mood::Joy,
        (true, false) => Mood::Shock,
    };
    let jump = -14. * (got * std::f32::consts::PI).sin();
    svgr!(<g transform={Transform::translate(place(i), 30.)}>
        <g transform={Transform::translate(65., 60. + jump)}>{face(skin, hair, mood)}</g>
        <rect x="5" y="128" width="120" height="216" rx="20" fill={NIGHT}/><rect x="13" y="140" width="104" height="192" rx="12" fill="#ffffff"/>
        {fade(gone, svgr!(<rect x="22" y="152" width="84" height="60" rx="16" fill="none" stroke="#b9bbd6" stroke-width="3" stroke-dasharray="8 7"/>))}
        {fade(got.min(1.) * (1. - gone), zoom(64., 182., 0.6 + 0.4 * got, svgr!(<g>
            <rect x="22" y="152" width="84" height="60" rx="16" fill={if friend { GREEN } else { RED }}/>{heart(64., 186., 1.35, "#ffffff")}</g>)))}
        {center(name, 65., 390., 32, SOFT, 500)}
    </g>)
}
/// A small heart on its way from the chat to a phone.
fn flight<'a>(f: &Frame, i: usize, start: f32) -> Svgr<'a> {
    let p = go(f, start);
    if p <= 0. || p >= 1. {
        return Svgr::empty();
    }
    let up = (p * std::f32::consts::PI).sin();
    // The heart for Mia goes above the heads of the team.
    let arc = if i == 4 {
        -215. * up.powf(0.35)
    } else {
        -90. * up
    };
    heart(
        mix(650., place(i) + 64., p),
        mix(162., 216., p) + arc,
        1.6,
        if i == 4 { GREEN } else { RED },
    )
}
/// The message in the chat. A dashed one waits and has no request yet.
fn bubble<'a>(waits: f32, y: f32) -> Svgr<'a> {
    at(
        360.,
        y,
        svgr!(<g>
        <rect width="360" height="92" rx="28" fill={ACCENT} opacity={1. - waits}/>
        <rect width="360" height="92" rx="28" fill="#ffffff" stroke={ACCENT} stroke-width="4" stroke-dasharray="14 9" opacity={waits}/>
        {text(DRAFT, 34., 60., 44, if waits > 0.5 { ACCENT } else { "#ffffff" })}{heart(290., 52., 1.6, if waits > 0.5 { RED } else { "#ffb3c1" })}</g>),
    )
}
fn ring<'a>(left: f32) -> Svgr<'a> {
    let around = std::f32::consts::TAU * 30.;
    svgr!(<g transform="translate(306 156) rotate(-90)" fill="none" stroke-width="9">
        <circle r="30" stroke="#e4e5f2"/>
        <circle r="30" stroke={ACCENT} stroke-dasharray={format!("{} {around}", (around * left).max(0.1))}/>
    </g>)
}
/// `smart` tells if the request waits for an undo.
fn stage<'a>(f: &Frame, smart: bool) -> Svgr<'a> {
    let t = f.seconds();
    let (send, undo) = if smart {
        (SEND_2, UNDO_2)
    } else {
        (SEND, UNDO)
    };
    let to_mia = smart && t >= SWITCH;
    let letters = match smart {
        false if t < SEND => typed(f, TYPING, 0.1, DRAFT.len()),
        true if t < SEND_2 || (UNDO_2 + 0.15..SEND_3).contains(&t) => DRAFT.len(),
        _ => 0,
    };
    let sent = spring(f, send);
    let back = show(f, undo);
    let mut messages = vec![];
    if t >= send {
        let y = mix(330., 110., sent);
        if smart {
            // The undo puts the text back into the field.
            let y = mix(y, 330., back);
            messages.push(fade(1. - back, bubble(1., y)));
            messages.push(fade(
                (1. - back) * show(f, send + 0.2),
                ring(1. - (t - send) / DELAY),
            ));
        } else {
            messages.push(fade((sent * 2.).min(1.) * (1. - back), bubble(0., y)));
            messages.push(fade(back, svgr!(<g>
                <rect x="360" y="110" width="360" height="92" rx="28" fill="none" stroke="#b9bbd6" stroke-width="3" stroke-dasharray="10 8"/>
                {text("Deleted", 394., 170., 40, SOFT)}</g>)));
        }
    }
    let mut can_undo = show(f, send + 0.2) * (1. - show(f, undo + 0.25));
    if smart && t >= SEND_3 {
        let gone = show(f, SENT);
        messages.push(bubble(1. - gone, mix(330., 110., spring(f, SEND_3))));
        messages.push(fade(
            show(f, SEND_3 + 0.2) * (1. - gone),
            ring((1. - (t - SEND_3) / DELAY).max(0.)),
        ));
        can_undo = show(f, SEND_3 + 0.2) * (1. - gone);
    }
    let hot = press(f, undo);
    let field = if letters > 0 {
        text(&DRAFT[..letters], 66., 465., 44, TEXT)
    } else {
        text("Message", 66., 465., 44, "#8c8da8")
    };
    let chat = svgr!(<g>
        {window(760., 520., if to_mia { "To: Mia" } else { "To: Team" })}
        <path d={if to_mia { "M186 32L198 44L210 32" } else { "M216 32L228 44L240 32" }} fill="none" stroke={TEXT} stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        {messages}
        {fade(can_undo, zoom(640., 255., 1. - 0.06 * hot, svgr!(<g>
            <rect x="560" y="222" width="160" height="66" rx="16" fill={if hot > 0. { ACCENT } else { "#eceef8" }}/>
            {center("Undo", 640., 268., 36, if hot > 0. { "#ffffff" } else { ACCENT }, 700)}</g>)))}
        <rect x="40" y="410" width="540" height="82" rx="16" fill="#ffffff" stroke={ACCENT} stroke-width="5"/>{field}
        <rect x="600" y="410" width="120" height="82" rx="16" fill={ACCENT}/><path d="M640 470L682 451L640 432L648 451Z" fill="#ffffff"/>
    </g>);
    let people: Vec<_> = (0..5)
        .map(|i| {
            let (got, gone) = match (smart, i) {
                (false, 0..4) => (
                    spring(f, SEND + FLIGHT + 0.08 * i as f32),
                    show(f, UNDO + 0.25),
                ),
                (true, 4) => (spring(f, SENT + FLIGHT), 0.),
                _ => (0., 0.),
            };
            person(i, got, gone)
        })
        .collect();
    let hearts: Vec<_> = if smart {
        vec![flight(f, 4, SENT)]
    } else {
        (0..4)
            .map(|i| flight(f, i, SEND + 0.08 * i as f32))
            .collect()
    };
    let alarm = if smart { 0. } else { show(f, SEND + FLIGHT) };
    let mut path = vec![
        (send - 9., 655., if smart { 265. } else { 330. }),
        (send - 0.7, 655., 462.),
        (undo - 0.7, 655., 266.),
    ];
    let mut presses = vec![send, undo];
    if smart {
        path.extend([
            (SWITCH - 0.6, 226., 42.),
            (SEND_3 - 0.6, 655., 462.),
            (SEND_3 + 0.5, 790., 480.),
        ]);
        presses.extend([SWITCH, SEND_3]);
    }
    svgr!(<g>{chat}
        <rect x="826" y="10" width="626" height="440" rx="26" fill="none" stroke="#b9bbd6" stroke-width="3" stroke-dasharray="12 10" opacity={1. - alarm}/>
        <rect x="826" y="10" width="626" height="440" rx="26" fill="none" stroke={RED} stroke-width="6" opacity={alarm}/>
        {text("Team", 850., 490., 34, if alarm > 0.5 { RED } else { SOFT })}
        {people}{hearts}{cursor(f, &path, &presses)}</g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let mut now = ("A message for Mia.", -1., TEXT);
        let mut leave = END + 0.4;
        for next in [
            ("It went to the team.", SEND + FLIGHT, RED),
            ("Undo comes too late.", UNDO + 0.25, RED),
            ("Let the request wait.", CODE, TEXT),
            ("The same wrong chat.", SEND_2, TEXT),
            ("Undo and nobody gets it.", UNDO_2, GREEN),
            ("Now send it to Mia.", SEND_3 - 0.25, TEXT),
            ("Only Mia gets it.", SENT + FLIGHT, GREEN),
        ] {
            if t < next.1 {
                leave = next.1;
                break;
            }
            now = next;
        }
        let words = caption(f, ctx, &[now], leave);
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, false)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, true)
        };
        // Line 3 is the call of the last click.
        let call = if t < UNDO_2 {
            ("send.stage('Love you', 'Team')", CALL)
        } else if t < SEND_3 {
            ("send.undo()", UNDO_2)
        } else {
            ("send.stage('Love you', 'Mia')", SEND_3)
        };
        let code = code_card(
            f,
            [
                ("const send = action(postMessage, 'send')", -9.),
                (
                    "  .extend(withAsync(), withUndoableCommit({ delayMs: 3000 }))",
                    EXTEND,
                ),
                call,
            ],
            1,
            &[SEND_2, UNDO_2, SEND_3].map(|t| (2, t)),
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withUndoableCommit")}</g>)
    }
}
