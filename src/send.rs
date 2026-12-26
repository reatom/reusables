//! A mail goes to the wrong address. An undo after the request is too late.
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
/// A mail with a heart on it.
fn envelope<'a>(x: f32, y: f32, size: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<g transform={format!("translate({x} {y}) scale({size})")}>
        <rect x="-42" y="-30" width="84" height="60" rx="9" fill={color} stroke="#ffffff" stroke-width="4"/>
        <path d="M-38 -25L0 6L38 -25" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>{heart(0., 10., 0.9, "#ffffff")}</g>)
}
/// A person with a phone. `got` goes from 0 to 1.
fn person<'a>(i: usize, got: f32) -> Svgr<'a> {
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
        {fade(got, envelope(65., 190., 0.7 + 0.3 * got, if friend { GREEN } else { RED }))}
        {center(name, 65., 390., 32, SOFT, 500)}
    </g>)
}
/// A mail on its way to a phone.
fn flight<'a>(f: &Frame, i: usize, start: f32) -> Svgr<'a> {
    let across = go(f, start);
    // The mail for Mia goes below the team, then up.
    let up = if i == 4 { go(f, start + 0.25) } else { across };
    if across <= 0. || up >= 1. {
        return Svgr::empty();
    }
    let low = if i == 4 { 514. } else { 440. };
    let color = if i == 4 { GREEN } else { RED };
    envelope(
        mix(640., place(i) + 65., across),
        mix(low, 220., up),
        0.7,
        color,
    )
}
/// The form of a new mail. `letters` of the text are typed.
fn form<'a>(f: &Frame, letters: usize, to_mia: f32, sends: &[f32]) -> Svgr<'a> {
    let down: f32 = sends.iter().map(|s| press(f, *s)).sum();
    let chip = |name: &'static str, width: f32| {
        svgr!(<g><rect x="190" y="92" width={width} height="60" rx="30" fill="#e4e5f2"/>{text(name, 214., 134., 38, TEXT)}
            <path d={format!("M{} 117L{} 129L{} 117", width + 142., width + 154., width + 166.)} fill="none" stroke={TEXT} stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>)
    };
    svgr!(<g>
        {window(760., 520., "New mail")}
        {text("To", 40., 134., 36, SOFT)}{fade(1. - to_mia, chip("Team", 192.))}{fade(to_mia, chip("Mia", 160.))}
        <path d="M24 170H736M24 252H736" stroke={HAIR} stroke-width="2"/>
        {text("Subject", 40., 224., 36, SOFT)}{text("Tonight", 196., 224., 38, TEXT)}
        {text(&DRAFT[..letters], 40., 336., 60, TEXT)}
        {if letters == DRAFT.len() { heart(338., 322., 1.7, RED) } else { Svgr::empty() }}
        {zoom(640., 451., 1. - 0.06 * down, svgr!(<g><rect x="560" y="414" width="160" height="74" rx="16" fill={ACCENT}/>{center("Send", 640., 464., 38, "#ffffff", 700)}</g>))}
    </g>)
}
/// The list of mails, which is behind the form.
fn inbox<'a>() -> Svgr<'a> {
    let rows: Vec<_> = [
        ("Ana", "Photos of the lake", "#d9536a"),
        ("Leo", "Lunch on Friday", "#3a9b77"),
        ("Mia", "Tonight", ACCENT),
    ]
    .into_iter()
    .enumerate()
    .map(|(i, (name, subject, color))| {
        at(24., 88. + 104. * i as f32, svgr!(<g>
            <circle cx="56" cy="50" r="34" fill={color}/>{center(&name[..1], 56., 62., 34, "#ffffff", 700)}
            {bold(name, 112., 44., 34, TEXT)}{text(subject, 112., 82., 30, SOFT)}
            <path d="M8 102H704" stroke={HAIR} stroke-width="2"/></g>))
    })
    .collect();
    svgr!(<g>{window(760., 520., "Inbox")}{rows}</g>)
}
/// The dark bar at the bottom. `left` is the rest of the wait, from 1 to 0.
fn toast<'a>(p: f32, label: &'static str, left: Option<f32>, undo: f32, down: f32) -> Svgr<'a> {
    let around = std::f32::consts::TAU * 20.;
    let ring = match left {
        Some(left) => {
            svgr!(<g transform="translate(74 451) rotate(-90)" fill="none" stroke-width="8">
            <circle r="20" stroke="#49495f"/>
            <circle r="20" stroke={MINT} stroke-dasharray={format!("{} {around}", (around * left).max(0.1))}/></g>)
        }
        None => Svgr::empty(),
    };
    let x = if left.is_some() { 116. } else { 56. };
    fade(
        p,
        at(
            0.,
            60. * (1. - p),
            svgr!(<g>
        <rect x="24" y="406" width="712" height="90" rx="18" fill={NIGHT}/>{ring}{text(label, x, 464., 38, PAPER)}
        {fade(undo, zoom(640., 451., 1. - 0.06 * down, svgr!(<g>
            <rect x="560" y="418" width="160" height="66" rx="14" fill={if down > 0. { ACCENT } else { "#35354c" }}/>
            {center("Undo", 640., 464., 36, PAPER, 700)}</g>)))}
    </g>),
        ),
    )
}
/// `smart` tells if the request waits for an undo.
fn stage<'a>(f: &Frame, smart: bool) -> Svgr<'a> {
    let t = f.seconds();
    let (send, undo) = if smart {
        (SEND_2, UNDO_2)
    } else {
        (SEND, UNDO)
    };
    // The form goes down after a click on Send and comes back after an undo.
    let mut away = go(f, send + 0.05);
    let mut bars = vec![];
    if smart {
        away *= 1. - go(f, undo + 0.05);
        away += go(f, SEND_3 + 0.05);
        let wait = |start: f32| Some((1. - (t - start) / DELAY).clamp(0., 1.));
        bars.push(toast(
            show(f, send + 0.35) * (1. - show(f, undo + 0.1)),
            "Sending",
            wait(send),
            1.,
            press(f, undo),
        ));
        bars.push(toast(
            show(f, SEND_3 + 0.35) * (1. - show(f, SENT)),
            "Sending",
            wait(SEND_3),
            1.,
            0.,
        ));
        bars.push(toast(show(f, SENT), "Sent to Mia", None, 0., 0.));
    } else {
        let late = show(f, undo + 0.25);
        bars.push(toast(
            show(f, send + 0.35),
            if late > 0. { "Already sent" } else { "Sent" },
            None,
            1. - late,
            press(f, undo),
        ));
        bars.push(fade(late, svgr!(<rect x="24" y="406" width="712" height="90" rx="18" fill="none" stroke={RED} stroke-width="6"/>)));
    }
    let letters = if smart {
        DRAFT.len()
    } else {
        typed(f, TYPING, 0.1, DRAFT.len())
    };
    let (to_mia, sends) = if smart {
        (show(f, SWITCH), vec![SEND_2, SEND_3])
    } else {
        (0., vec![SEND])
    };
    let mail = svgr!(<g>
        {inbox()}<g clip-path="url(#mail)">{if away < 1. { at(0., 530. * away, form(f, letters, to_mia, &sends)) } else { Svgr::empty() }}</g>{bars}
    </g>);
    let people: Vec<_> = (0..5)
        .map(|i| {
            let got = match (smart, i) {
                (false, 0..4) => spring(f, SEND + FLIGHT + 0.08 * i as f32),
                (true, 4) => spring(f, SENT + FLIGHT + 0.25),
                _ => 0.,
            };
            person(i, got)
        })
        .collect();
    let mails: Vec<_> = if smart {
        vec![flight(f, 4, SENT)]
    } else {
        (0..4)
            .map(|i| flight(f, i, SEND + 0.08 * i as f32))
            .collect()
    };
    let alarm = if smart { 0. } else { show(f, SEND + FLIGHT) };
    let rest = (790., 330.);
    let mut path = vec![
        if smart {
            (send - 9., rest.0, rest.1)
        } else {
            (send - 9., 500., 330.)
        },
        (send - 0.7, 662., 462.),
        (send + 0.3, 700., 360.),
        (undo - 0.6, 662., 462.),
        (undo + 0.35, rest.0, rest.1),
    ];
    let mut presses = vec![send, undo];
    if smart {
        path.pop();
        path.extend([
            (SWITCH - 0.6, 346., 130.),
            (SEND_3 - 0.6, 662., 462.),
            (SEND_3 + 0.3, rest.0, rest.1),
        ]);
        presses.extend([SWITCH, SEND_3]);
    }
    svgr!(<g>{mail}
        <rect x="826" y="10" width="626" height="440" rx="26" fill="none" stroke="#b9bbd6" stroke-width="3" stroke-dasharray="12 10" opacity={1. - alarm}/>
        <rect x="826" y="10" width="626" height="440" rx="26" fill="none" stroke={RED} stroke-width="6" opacity={alarm}/>
        {text("Team", 850., 490., 34, if alarm > 0.5 { RED } else { SOFT })}
        {people}{mails}{cursor(f, &path, &presses)}</g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let mut now = ("A mail for Mia.", -1., TEXT);
        let mut leave = END + 0.4;
        for next in [
            ("It went to the team.", SEND + FLIGHT, RED),
            ("Undo comes too late.", UNDO + 0.25, RED),
            ("Let the request wait.", CODE, TEXT),
            ("The same wrong address.", SEND_2, TEXT),
            ("Undo and nobody gets it.", UNDO_2, GREEN),
            ("Now send it to Mia.", SEND_3 - 0.25, TEXT),
            ("Only Mia gets it.", SENT + FLIGHT + 0.25, GREEN),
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
                ("const send = action(postMail, 'send')", -9.),
                (
                    "  .extend(withAsync(), withUndoableCommit({ delayMs: 3000 }))",
                    EXTEND,
                ),
                call,
            ],
            1,
            &[SEND_2, UNDO_2, SEND_3].map(|t| (2, t)),
        );
        svgr!(<g><defs><clipPath id="mail"><rect x="-2" y="-2" width="764" height="524" rx="24"/></clipPath></defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withUndoableCommit")}</g>)
    }
}
