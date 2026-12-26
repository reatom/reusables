//! Each new message pulls the chat down, away from the door code.
use super::*;
use cues::follow::*;
use ui::*;

/// The door code is message 1. The messages from 8 come during the film.
const MESSAGES: [&str; 12] = [
    "Come at eight.",
    "Door code: 4172",
    "Who has a speaker?",
    "I do.",
    "Great!",
    "And the cake?",
    "Mia has it.",
    "It is huge.",
    "Chairs?",
    "Six.",
    "We need nine.",
    "The food is here!",
];
const OLD: usize = 8;
/// The scroll position that shows the door code.
const CODE_TOP: f32 = 40.;
/// The scroll position at the end of `n` messages.
const fn end(n: usize) -> f32 {
    96. * n as f32 - 400.
}

#[derive(Debug)]
pub struct Story;

/// The chat. `news` has the time of each new message.
fn phone<'a>(
    f: &mut Frame,
    ctx: &FFramesContext<'a, '_>,
    top: f32,
    news: &[f32],
    mark: (f32, &'static str),
    down: Svgr<'a>,
) -> Svgr<'a> {
    let t = f.seconds();
    let mut rows = vec![];
    for (i, message) in MESSAGES.iter().enumerate() {
        let p = match i.checked_sub(OLD) {
            None => 1.,
            Some(n) if n < news.len() && t >= news[n] => show(f, news[n]),
            _ => break,
        };
        let font = FontQuery {
            family: "Inter",
            weight: 500,
            size: 38,
            ..Default::default()
        };
        let width = f.text_width(ctx, font, message).unwrap_or(300) as f32 + 46.;
        let hot = i == 1;
        rows.push(at(42., 100. + 96. * i as f32 - top, fade(p, svgr!(<g>
            <rect width={width} height="82" rx="24" fill={if hot { ACCENT } else { "#eceef8" }}/>
            {text(*message, 22., 54., 38, if hot { "#ffffff" } else { TEXT })}
            <rect x="-8" y="-8" width={width + 16.} height="98" rx="30" fill="none" stroke={mark.1} stroke-width="6" opacity={if hot { mark.0 } else { 0. }}/>
        </g>))));
    }
    svgr!(<g>
        <rect y="14" width="560" height="520" rx="48" fill="#151134" opacity="0.1"/><rect width="560" height="520" rx="48" fill={NIGHT}/>
        <g clip-path="url(#screen)"><rect x="14" y="14" width="532" height="492" fill="#ffffff"/>{rows}
            <rect x="14" y="14" width="532" height="72" fill="#e4e5f2"/>{text("Party at Ana's", 44., 63., 36, TEXT)}{down}</g>
    </g>)
}
/// The door of Ana. `digits` has the time of each key.
fn door<'a>(f: &Frame, digits: &[(f32, char)], open: f32, bad: f32) -> Svgr<'a> {
    let t = f.seconds();
    // A point of the door leaf, which turns around its left edge.
    let point = |u: f32, v: f32| {
        let (high, low) = (56. + 40. * open * u, 470. + 30. * open * u);
        format!(
            "{:.1} {:.1}",
            136. + mix(308., 100., open) * u,
            mix(high, low, v)
        )
    };
    let quad = |a: f32, b: f32, c: f32, d: f32| {
        format!(
            "M{}L{}L{}L{}Z",
            point(a, b),
            point(c, b),
            point(c, d),
            point(a, d)
        )
    };
    let color = if open > 0. {
        GREEN
    } else if bad > 0. {
        RED
    } else {
        TEXT
    };
    let keys: Vec<_> = (0..9)
        .map(|k| {
            let label = char::from(b'1' + k as u8);
            let down: f32 = digits.iter().filter(|d| d.1 == label).map(|d| press(f, d.0)).sum();
            let (x, y) = (28. + 84. * (k % 3) as f32, 124. + 70. * (k / 3) as f32);
            zoom(x + 38., y + 30., 1. - 0.08 * down.min(1.), svgr!(<g>
                <rect x={x} y={y} width="76" height="60" rx="12" fill={if down > 0. { ACCENT } else { "#eceef8" }}/>
                {center(label, x + 38., y + 43., 34, if down > 0. { "#ffffff" } else { SOFT }, 500)}</g>))
        })
        .collect();
    let slots: Vec<_> = (0..4)
        .map(|i| {
            let x = 28. + 63. * i as f32;
            let digit = digits.get(i).filter(|d| t >= d.0);
            svgr!(<g><rect x={x} y="28" width="54" height="76" rx="10" fill={BG} stroke={HAIR} stroke-width="3"/>
                {if let Some((_, c)) = digit { center(*c, x + 27., 82., 46, color, 700) } else { Svgr::empty() }}</g>)
        })
        .collect();
    let shake = 9. * (t * 60.).sin() * press(f, BAD);
    let knob = point(0.92, 0.52);
    svgr!(<g transform="translate(700 0)">{card(920., 520., "#d8dcef", "#c3c8e2")}
        <path d="M1 470H919V498Q919 519 898 519H22Q1 519 1 498Z" fill="#b3b8d6"/>
        <rect x="120" y="40" width="340" height="430" rx="14" fill="#8a5a44" stroke={TEXT} stroke-width="4"/>
        <rect x="136" y="56" width="308" height="414" fill="#ffe7ad"/>
        <g transform={Transform::translate(345., 230. + 26. * (1. - open))}>
            <path d="M-55 240V100Q-55 60 0 60T55 100V240Z" fill={SKY} stroke={TEXT} stroke-width="4"/>{face("#f6d7bd", "#b5482f", Mood::Joy)}</g>
        <rect x="138" y="468" width="304" height="30" fill="#b3b8d6"/>
        <path d={quad(0., 0., 1., 1.)} fill="#b5482f" stroke={TEXT} stroke-width="4" stroke-linejoin="round"/>
        <path d={quad(0.11, 0.08, 0.82, 0.4)} fill="#9c3b25"/><path d={quad(0.11, 0.47, 0.82, 0.9)} fill="#9c3b25"/>
        <g transform={format!("translate({knob})")}><circle r="11" fill={GOLD} stroke={TEXT} stroke-width="3"/></g>
        <g transform={Transform::translate(540. + shake, 70.)}>
            <rect width="300" height="350" rx="24" fill="#ffffff" stroke={if color == TEXT { "#b9bbd6" } else { color }} stroke-width={if color == TEXT { 3. } else { 7. }}/>
            {slots}{keys}</g>
    </g>)
}
/// A finger that pulls the chat down by `way` pixels.
fn drag<'a>(f: &Frame, start: f32, way: f32) -> Svgr<'a> {
    let p = show(f, start - 0.2) * (1. - show(f, start + 0.5));
    touch(400., 140. + way * go(f, start), p)
}
fn fault<'a>(f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
    let mut top = mix(end(OLD), CODE_TOP, go(f, DRAG));
    top = mix(top, end(9), show(f, NEW[0]));
    top = mix(top, 200., go(f, DRAG_AGAIN));
    top = mix(top, end(10), show(f, NEW[1]));
    top = mix(top, end(11), show(f, NEW[2]));
    let chat = phone(
        f,
        ctx,
        top,
        &NEW,
        (show(f, DRAG + 0.5), ACCENT),
        Svgr::empty(),
    );
    let pull: f32 = NEW.iter().map(|t| press(f, *t)).sum();
    let digits = [
        (DIGITS[0], '4'),
        (DIGITS[1], '7'),
        (DIGITS[2], '1'),
        (DIGITS[3], '1'),
    ];
    svgr!(<g>{chat}
        {fade(show(f, NEW[0]), at(0., 40. * pull, svgr!(<path d="M630 130V340M602 310L630 342L658 310" stroke={RED} stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>)))}
        {door(f, &digits, 0., show(f, BAD))}
        {drag(f, DRAG, end(OLD) - CODE_TOP)}{drag(f, DRAG_AGAIN, end(9) - 200.)}</g>)
}
fn fixed<'a>(f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
    let mut top = mix(end(OLD), CODE_TOP, go(f, DRAG_2));
    top = mix(top, end(11), show(f, DOWN));
    top = mix(top, end(12), show(f, FOOD));
    let news = [NEW_2[0], NEW_2[1], NEW_2[2], FOOD];
    let bump: f32 = NEW_2.iter().map(|t| press(f, *t)).sum();
    let there = show(f, DRAG_2 + 0.15) * (1. - show(f, DOWN + 0.1));
    let size = (0.7 + 0.3 * there) * (1. + 0.18 * bump - 0.1 * press(f, DOWN));
    let down = fade(
        there,
        svgr!(<g transform={format!("translate(478 440) scale({size})")}>
        <circle r="42" fill={ACCENT}/><path d="M0 -17V15M-14 2L0 16L14 2" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>),
    );
    let chat = phone(f, ctx, top, &news, (show(f, DRAG_2 + 0.5), GREEN), down);
    let digits = [
        (DIGITS_2[0], '4'),
        (DIGITS_2[1], '1'),
        (DIGITS_2[2], '7'),
        (DIGITS_2[3], '2'),
    ];
    let tap = show(f, DOWN - 0.2) * (1. - show(f, DOWN + 0.2));
    svgr!(<g>{chat}{door(f, &digits, go(f, OPEN), 0.)}
        {drag(f, DRAG_2, end(OLD) - CODE_TOP)}{touch(478., 440., tap)}</g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let mut now = ("Find the door code.", -1., TEXT);
        let mut leave = END + 0.4;
        for next in [
            ("New messages pull it away.", NEW[0], RED),
            ("The door stays shut.", BAD, RED),
            ("Follow only at the end.", CODE, TEXT),
            ("Back to the door code.", DRAG_2, TEXT),
            ("The chat stays in place.", NEW_2[0], GREEN),
            ("The door opens.", OPEN, GREEN),
            ("Down goes to the new ones.", DOWN, GREEN),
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
            fault(f, ctx)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            fixed(f, ctx)
        };
        let code = code_card(
            f,
            [
                ("const chat = reatomStickToBottom('chat')", LINES[0]),
                ("<ul ref={chat.ref}>{messages().map(row)}</ul>", LINES[1]),
                (
                    "{chat.isFollowing() || <Down go={wrap(chat.scrollToEnd)} />}",
                    LINES[2],
                ),
            ],
            0,
            &[(1, NEW_2[0]), (1, NEW_2[1]), (1, NEW_2[2]), (2, DOWN)],
        );
        svgr!(<g><defs><clipPath id="screen"><rect x="14" y="14" width="532" height="492" rx="34"/></clipPath></defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomStickToBottom")}</g>)
    }
}
