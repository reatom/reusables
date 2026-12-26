//! Three voice messages play at once, and nobody understands them.
use super::*;
use cues::queue::*;
use ui::*;

struct Person {
    skin: &'static str,
    hair: &'static str,
    color: &'static str,
    says: &'static str,
}
const PEOPLE: [Person; 3] = [
    Person {
        skin: "#f3c9a5",
        hair: "#5b3a1e",
        color: "#6563a3",
        says: "Buy some bread.",
    },
    Person {
        skin: "#c98d5f",
        hair: "#2b2f59",
        color: "#d9640f",
        says: "Not the white one.",
    },
    Person {
        skin: "#f6d7bd",
        hair: "#b5482f",
        color: "#0b7d8f",
        says: "And two eggs.",
    },
];
const CODE_LINES: [&str; 3] = [
    "const queue = reatomActionQueue('queue')",
    "const listen = (voice) =>",
    "  queue.add(voice.from, (signal) => play(voice, signal))",
];

#[derive(Debug)]
pub struct Story;

/// How loud person `i` is, `s` seconds after the message starts.
fn volume(i: usize, s: f32) -> f32 {
    WORDS[i]
        .iter()
        .filter(|(at, _)| s >= *at)
        .map(|(at, _)| ((s - at) * 14.).min(1.) * (-(s - at) / 0.22).exp())
        .fold(0., f32::max)
}
fn face<'a>(person: &Person, mouth: f32) -> Svgr<'a> {
    let lips = if mouth > 0.04 {
        svgr!(<ellipse cy="26" rx={9. + 3. * mouth} ry={3. + 13. * mouth} fill={TEXT}/>)
    } else {
        svgr!(<path d="M-13 24Q0 32 13 24" fill="none" stroke={TEXT} stroke-width="4" stroke-linecap="round"/>)
    };
    svgr!(<g>
        <circle r="50" fill={person.skin} stroke={TEXT} stroke-width="4"/>
        <path d="M-50 -4C-52 -62 52 -62 50 -4C30 -14 20 -30 8 -34C-6 -20 -30 -12 -50 -4Z" fill={person.hair} stroke={TEXT} stroke-width="4" stroke-linejoin="round"/>
        <circle cx="-16" cy="4" r="5" fill={TEXT}/><circle cx="16" cy="4" r="5" fill={TEXT}/>{lips}
    </g>)
}
/// One voice message. The bars have the loudness of its words.
fn message<'a>(f: &Frame, i: usize, tap: f32, start: f32) -> Svgr<'a> {
    let person = &PEOPLE[i];
    let color = person.color;
    let t = f.seconds();
    let s = t - start;
    let playing = (0. ..VOICE).contains(&s);
    let waits = t >= tap && s < 0.;
    let bars: Vec<_> = (0..28)
        .map(|k| {
            let part = k as f32 / 28.;
            let rough = 0.75 + 0.25 * (k as f32 * 2.7 + i as f32).sin();
            let h = 10. + 62. * volume(i, part * VOICE + 0.04) * rough;
            let fill = if s / VOICE > part { color } else { "#cfd0e4" };
            svgr!(<rect x={216. + 15. * k as f32} y={62. - h / 2.} width="8" height={h} rx="4" fill={fill}/>)
        })
        .collect();
    let icon = if playing {
        svgr!(<g fill="#ffffff"><rect x="147" y="46" width="8" height="32" rx="2"/><rect x="161" y="46" width="8" height="32" rx="2"/></g>)
    } else {
        svgr!(<path d="M150 46L174 62L150 78Z" fill={if waits { color } else { "#ffffff" }}/>)
    };
    let lit = if playing {
        show(f, start)
    } else {
        1. - show(f, start + VOICE)
    };
    let lit = if s < 0. { 0. } else { lit };
    let down = 1. - 0.12 * press(f, tap);
    svgr!(<g transform={Transform::translate(40., 92. + 142. * i as f32)}>
        <rect width="780" height="124" rx="20" fill="#f7f7fc" stroke={HAIR} stroke-width="2"/>
        {fade(lit, svgr!(<rect width="780" height="124" rx="20" fill="#ffffff" stroke={color} stroke-width="5"/>))}
        <g transform="translate(64 64) scale(0.82)">{face(person, if playing { volume(i, s) } else { 0. })}</g>
        {zoom(158., 62., down, svgr!(<g>
            <circle cx="158" cy="62" r="34" fill={if waits { "#ffffff" } else { color }} stroke={color} stroke-width="4"/>{icon}
        </g>))}{bars}
        <text x="750" y="74" text-anchor="end" font-family="Inter" font-weight="500" font-size="34" fill={if waits { color } else { SOFT }}>{if waits { "Waits" } else { "0:02" }}</text>
    </g>)
}
/// The words at the time when they are heard, and one time line for each person.
fn heard<'a>(
    f: &mut Frame,
    ctx: &FFramesContext<'a, '_>,
    starts: [f32; 3],
    mixed: bool,
) -> Svgr<'a> {
    let t = f.seconds();
    let from = starts[0];
    let size = if mixed { 70 } else { 62 };
    let font = FontQuery {
        family: "Inter",
        weight: 700,
        size,
        ..Default::default()
    };
    let mut lines = vec![];
    let mut lanes = vec![];
    for (i, person) in PEOPLE.iter().enumerate() {
        let n = i as f32;
        let (mut x, y) = if mixed {
            (40. + 9. * n, 226. + 20. * n)
        } else {
            (40., 170. + 86. * n)
        };
        let mut words = vec![];
        for (word, (at, _)) in person.says.split(' ').zip(WORDS[i]) {
            let p = show(f, starts[i] + at);
            words.push(fade(
                p,
                bold(word, x, y + 14. * (1. - p), size as i32, person.color),
            ));
            x += f.text_width(ctx, font.clone(), word).unwrap_or(0) as f32 + 16.;
        }
        lines.push(fade(if mixed { 0.8 } else { 1. }, svgr!(<g>{words}</g>)));
        // Six seconds fill the line: three messages, one after another.
        let scale = 620. / (3. * VOICE);
        let y = 410. + 28. * n;
        let left = 40. + (starts[i] - from) * scale;
        let long = (t - starts[i]).clamp(0., VOICE) * scale;
        lanes.push(svgr!(<g>
            <rect x="40" y={y + 5.} width="620" height="6" rx="3" fill="#e4e5f2"/>
            {if long > 0. { svgr!(<rect x={left} y={y} width={long.max(16.)} height="16" rx="8" fill={person.color}/>) } else { Svgr::empty() }}
        </g>));
    }
    let edge = if mixed {
        show(f, starts[2])
    } else {
        show(f, DONE)
    };
    let color = if mixed { RED } else { GREEN };
    let done = if mixed { 0. } else { show(f, DONE) };
    svgr!(<g transform="translate(920 0)">{card(700., 520., "#ffffff", HAIR)}
        {fade(edge, svgr!(<rect width="700" height="520" rx="22" fill="none" stroke={color} stroke-width="5"/>))}
        {text("What is heard", 40., 60., 34, SOFT)}{tick(640., 48., 44., done, GREEN)}{lines}{lanes}
    </g>)
}
fn stage<'a>(
    f: &mut Frame,
    ctx: &FFramesContext<'a, '_>,
    taps: [f32; 3],
    queued: bool,
) -> Svgr<'a> {
    let starts = if queued {
        [turn(0), turn(1), turn(2)]
    } else {
        taps
    };
    let messages: Vec<_> = (0..3).map(|i| message(f, i, taps[i], starts[i])).collect();
    let mut keys = vec![if queued {
        (taps[0] - 9., 876., 380.)
    } else {
        (taps[0] - 9., 620., 440.)
    }];
    for (i, tap) in taps.into_iter().enumerate() {
        let wait = if i == 0 { 0.6 } else { 0.45 };
        keys.push((tap - wait, 205., 178. + 142. * i as f32));
    }
    keys.push((taps[2] + 0.3, 876., 380.));
    let words = heard(f, ctx, starts, !queued);
    svgr!(<g>{window(860., 520., "Family chat")}{messages}{words}{cursor(f, &keys, &taps)}</g>)
}
/// The code card. The queue is the new line, so the mark is on line 1.
fn code_card<'a>(f: &Frame) -> Svgr<'a> {
    let lines: Vec<_> = CODE_LINES
        .iter()
        .enumerate()
        .map(|(i, line)| {
            let n = typed(f, LINES[i], 0.02, line.len());
            ts(&line[..n], 48., 74. + 66. * i as f32, 42)
        })
        .collect();
    let hot: f32 = SECOND.iter().map(|s| press(f, *s - 0.02)).sum();
    svgr!(<g>{card(1620., 238., NIGHT, NIGHT)}
        <rect x="24" y="28" width="1572" height="60" rx="10" fill={ACCENT} opacity={0.42 * show(f, LINES[0])}/>
        <rect x="24" y="160" width="1572" height="60" rx="10" fill={MINT} opacity={0.35 * hot.min(1.)}/>{lines}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let (words, from, to, color) = if t < FIRST[2] {
            ("Three voice messages.", -1., FIRST[2], TEXT)
        } else if t < CODE {
            ("All talk at once.", FIRST[2], CODE, RED)
        } else if t < SECOND[0] {
            ("Put them in a queue.", CODE, SECOND[0], TEXT)
        } else if t < turn(1) {
            ("The same three taps.", SECOND[0], turn(1), TEXT)
        } else {
            ("One voice at a time.", turn(1), END + 0.4, GREEN)
        };
        let words = caption(f, ctx, &[(words, from, color)], to);
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, ctx, FIRST, false)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, ctx, SECOND, true)
        };
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code_card(f)))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomActionQueue")}</g>)
    }
}
