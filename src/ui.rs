//! App windows, code, captions and input devices that the films share.
use super::*;

pub const BG: &str = "#f1f2fa";
pub const TEXT: &str = "#171721";
pub const SOFT: &str = "#55556e";
pub const HAIR: &str = "#d4d5e7";
pub const ACCENT: &str = "#6563a3";
pub const NIGHT: &str = "#171721";
pub const RED: &str = "#c92a45";
pub const GREEN: &str = "#087053";
pub const GOLD: &str = "#ffda88";
pub const SKY: &str = "#9cc4ff";
pub const LEFT: f32 = 150.;

type Runtime = LazyLock<AnimationRuntime>;
static MOVE: Runtime = LazyLock::new(|| AnimationRuntime::new(0.5, &Easing::EaseInOut));
static OUT: Runtime = LazyLock::new(|| AnimationRuntime::new(0.3, &Easing::EaseOut));
static SPRING: Runtime = LazyLock::new(|| {
    let easing = Easing::Spring {
        mass: 1.,
        stiffness: 260.,
        damping: 21.,
    };
    AnimationRuntime::new(0.7, &easing)
});
fn run(f: &Frame, on_second: f32, animation_runtime: &AnimationRuntime) -> f32 {
    f.animate_runtime(AnimateRuntimeInput {
        on_second,
        from: 0.,
        to: 1.,
        animation_runtime,
    })
}
/// 0 to 1 for a move from one place to another.
pub fn go(f: &Frame, at: f32) -> f32 {
    run(f, at, &MOVE)
}
/// 0 to 1 for something that appears.
pub fn show(f: &Frame, at: f32) -> f32 {
    run(f, at, &OUT)
}
/// 0 to 1 with a small overshoot.
pub fn spring(f: &Frame, at: f32) -> f32 {
    run(f, at, &SPRING)
}
/// 0 to 1 for a long, slow move.
pub fn glide(f: &Frame, at: f32) -> f32 {
    run(f, at, &SETTLE)
}
/// A short press: 1 at `at`, back to 0 after a quarter of a second.
pub fn press(f: &Frame, at: f32) -> f32 {
    let t = f.seconds() - at;
    if (0. ..0.25).contains(&t) {
        1. - t * 4.
    } else {
        0.
    }
}
pub fn mix(a: f32, b: f32, p: f32) -> f32 {
    a + (b - a) * p
}
/// How many letters are typed.
pub fn typed(f: &Frame, at: f32, gap: f32, len: usize) -> usize {
    // The small term keeps a letter on its own frame in spite of rounding.
    let n = (f.seconds() - at) / gap + 1. + 0.001;
    (n.max(0.) as usize).min(len)
}
pub fn at<'a>(x: f32, y: f32, child: Svgr<'a>) -> Svgr<'a> {
    svgr!(<g transform={Transform::translate(x, y)}>{child}</g>)
}
pub fn fade<'a>(opacity: f32, child: Svgr<'a>) -> Svgr<'a> {
    if opacity <= 0.001 {
        return Svgr::empty();
    }
    svgr!(<g opacity={opacity.min(1.)}>{child}</g>)
}
/// Scale around a point.
pub fn zoom<'a>(x: f32, y: f32, s: f32, child: Svgr<'a>) -> Svgr<'a> {
    svgr!(<g transform={format!("translate({x} {y}) scale({s}) translate({} {})", -x, -y)}>{child}</g>)
}
pub fn text<'a>(s: impl Into<String>, x: f32, y: f32, size: i32, color: &'static str) -> Svgr<'a> {
    let s: String = s.into();
    svgr!(<text x={x} y={y} font-family="Inter" font-weight="500" font-size={size} fill={color}>{s}</text>)
}
pub fn bold<'a>(s: impl Into<String>, x: f32, y: f32, size: i32, color: &'static str) -> Svgr<'a> {
    let s: String = s.into();
    svgr!(<text x={x} y={y} font-family="Inter" font-weight="700" font-size={size} fill={color}>{s}</text>)
}
pub fn mono<'a>(s: impl Into<String>, x: f32, y: f32, size: i32, color: &'static str) -> Svgr<'a> {
    let s: String = s.into();
    svgr!(<text x={x} y={y} font-family={MONO} font-weight="500" font-size={size} fill={color}>{s}</text>)
}
pub fn card<'a>(w: f32, h: f32, fill: &'static str, stroke: &'static str) -> Svgr<'a> {
    svgr!(<g>
        <rect x="0" y="14" width={w} height={h} rx="24" fill="#151134" opacity="0.07"/>
        <rect x="-1" y="5" width={w + 2.} height={h} rx="24" fill="#151134" opacity="0.06"/>
        <rect width={w} height={h} rx="22" fill={fill} stroke={stroke} stroke-width="2"/>
    </g>)
}
/// A check mark that is drawn while `p` goes from 0 to 1.
pub fn tick<'a>(x: f32, y: f32, size: f32, p: f32, color: &'static str) -> Svgr<'a> {
    fade(
        p,
        zoom(
            x,
            y,
            size * (0.6 + 0.4 * p) / 40.,
            at(
                x,
                y,
                svgr!(<path d="M-16 1L-5 12L17 -12"
        fill="none" stroke={color} stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>),
            ),
        ),
    )
}
/// An app window with a bar at the top.
pub fn window<'a>(w: f32, h: f32, title: &'static str) -> Svgr<'a> {
    svgr!(<g>
        {card(w, h, "#ffffff", HAIR)}
        <path d={format!("M1 72V23Q1 1 23 1H{}Q{} 1 {} 23V72Z", w - 23., w - 1., w - 1.)} fill="#e4e5f2"/>
        {text(title, 40., 49., 36, TEXT)}
    </g>)
}
pub fn cross<'a>(x: f32, y: f32, r: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<path d={format!("M{} {}L{} {}M{} {}L{} {}", x - r, y - r, x + r, y + r, x + r, y - r, x - r, y + r)}
        stroke={color} stroke-width="4" stroke-linecap="round"/>)
}
/// A sentence at the top. The words come in one after another.
pub fn caption<'a>(
    f: &mut Frame,
    ctx: &FFramesContext<'a, '_>,
    parts: &[(&'static str, f32, &'static str)],
    leave: f32,
) -> Svgr<'a> {
    let size = 84;
    let font = FontQuery {
        family: "Inter",
        weight: 700,
        size,
        ..Default::default()
    };
    let gone = show(f, leave - 0.2);
    if gone >= 1. || f.seconds() < parts[0].1 {
        return Svgr::empty();
    }
    let space = 22.;
    let mut x = LEFT;
    let mut words = vec![];
    for (sentence, start, color) in parts {
        for (i, word) in sentence.split(' ').enumerate() {
            let p = show(f, start + i as f32 * 0.055);
            words.push(fade(
                p,
                bold(word, x, 170. + 26. * (1. - p), size as i32, color),
            ));
            x += f.text_width(ctx, font.clone(), word).unwrap_or(0) as f32 + space;
        }
    }
    fade(1. - gone, svgr!(<g>{words}</g>))
}
pub fn cursor<'a>(f: &Frame, keys: &[(f32, f32, f32)], clicks: &[f32]) -> Svgr<'a> {
    let (mut x, mut y) = (keys[0].1, keys[0].2);
    for (when, kx, ky) in &keys[1..] {
        let p = go(f, *when);
        x = mix(x, *kx, p);
        y = mix(y, *ky, p);
    }
    let down: f32 = clicks.iter().map(|c| press(f, *c)).sum();
    let ring = svgr!(<circle r={12. + 46. * (1. - down)} fill="none" stroke={ACCENT} stroke-width="5" opacity={down}/>);
    svgr!(<g transform={Transform::translate(x, y)}>
        {if down > 0. { ring } else { Svgr::empty() }}
        <g transform={format!("scale({})", 1.9 - 0.3 * down)}>
            <path d="M0 0V29L7 22L12 34L18 31.500L13 20H23Z" fill="#171721" stroke="#ffffff" stroke-width="2.500" stroke-linejoin="round"/>
        </g>
    </g>)
}
pub fn key<'a>(label: &'static str, x: f32, y: f32, w: f32, down: f32) -> Svgr<'a> {
    svgr!(<g transform={Transform::translate(x, y)}>
        <rect y="10" width={w} height="120" rx="20" fill="#b9bbd6"/>
        <g transform={Transform::translate(0., 9. * down)}>
            <rect width={w} height="120" rx="20" fill="#ffffff" stroke="#b9bbd6" stroke-width="3"/>
            <text x={w / 2.} y="82" text-anchor="middle" font-family="Inter" font-weight="500" font-size="62" fill="#171721">{label}</text>
        </g>
    </g>)
}
/// Splits a line of TypeScript into colored parts.
fn tokens(line: &str) -> Vec<(usize, String, &'static str)> {
    let chars: Vec<char> = line.chars().collect();
    let mut out = vec![];
    let mut i = 0;
    while i < chars.len() {
        let start = i;
        let c = chars[i];
        i += 1;
        if c == ' ' {
            continue;
        }
        let color = if c == '\'' || c == '`' {
            while i < chars.len() && chars[i] != c {
                i += 1;
            }
            i = (i + 1).min(chars.len());
            MINT
        } else if c.is_alphanumeric() {
            while i < chars.len() && (chars[i].is_alphanumeric() || chars[i] == '_') {
                i += 1;
            }
            let word: String = chars[start..i].iter().collect();
            if c.is_numeric() {
                GOLD
            } else if (start == 0 || chars[start - 1] != '.') && [
                "const", "export", "extends", "type", "return", "null", "import", "from",
            ]
            .contains(&&*word)
            {
                LILAC
            } else if chars.get(i) == Some(&'(') || word.starts_with("with") {
                SKY
            } else {
                PAPER
            }
        } else {
            while i < chars.len() && !chars[i].is_alphanumeric() && !" '`".contains(chars[i]) {
                i += 1;
            }
            "#a9aac4"
        };
        out.push((start, chars[start..i].iter().collect(), color));
    }
    out
}
pub fn ts<'a>(line: &str, x: f32, y: f32, size: i32) -> Svgr<'a> {
    let parts: Vec<_> = tokens(line)
        .into_iter()
        .map(|(col, s, color)| mono(s, x + col as f32 * size as f32 * 0.6, y, size, color))
        .collect();
    svgr!(<g>{parts}</g>)
}
/// Three lines of code on a dark card. `new` is when line 2 is typed,
/// `call` when line 3 is typed, `used` when line 3 runs.
pub fn snippet<'a>(
    f: &Frame,
    lines: [&'static str; 3],
    new: f32,
    call: f32,
    used: &[f32],
) -> Svgr<'a> {
    let size = 42;
    let line = |i: usize, start: f32| {
        let n = typed(f, start, 0.02, lines[i].len());
        ts(&lines[i][..n], 48., 74. + 66. * i as f32, size)
    };
    let hot: f32 = used.iter().map(|u| press(f, *u - 0.02)).sum();
    let mark = show(f, new);
    svgr!(<g>
        {card(1620., 238., NIGHT, NIGHT)}
        <rect x="24" y="94" width="1572" height="60" rx="10" fill="#6563a3" opacity={0.42 * mark}/>
        <rect x="24" y="160" width="1572" height="60" rx="10" fill="#77d6b3" opacity={0.35 * hot.min(1.)}/>
        {ts(lines[0], 48., 74., size)}{line(1, new)}{line(2, call)}
    </g>)
}
/// Three lines of code, each typed at its own time. `mark` is the new line,
/// `used` has the lines that run and their times.
pub fn code_card<'a>(
    f: &Frame,
    lines: [(&'static str, f32); 3],
    mark: usize,
    used: &[(usize, f32)],
) -> Svgr<'a> {
    let rows: Vec<_> = lines
        .iter()
        .enumerate()
        .map(|(i, (line, start))| {
            let n = typed(f, *start, 0.02, line.len());
            let hot: f32 = used
                .iter()
                .filter(|(row, _)| *row == i)
                .map(|(_, t)| press(f, *t - 0.02))
                .sum();
            let y = 66. * i as f32;
            svgr!(<g>
                <rect x="24" y={28. + y} width="1572" height="60" rx="10" fill={ACCENT} opacity={if i == mark { 0.42 * show(f, *start) } else { 0. }}/>
                <rect x="24" y={28. + y} width="1572" height="60" rx="10" fill={MINT} opacity={0.35 * hot.min(1.)}/>
                {ts(&line[..n], 48., 74. + y, 42)}
            </g>)
        })
        .collect();
    svgr!(<g>{card(1620., 238., NIGHT, NIGHT)}{rows}</g>)
}
pub enum Mood {
    Calm,
    Joy,
    Shock,
    /// The mouth is open from 0 to 1.
    Talk(f32),
}
/// A head with a radius of 50.
pub fn face<'a>(skin: &'static str, hair: &'static str, mood: Mood) -> Svgr<'a> {
    let eyes = if matches!(mood, Mood::Shock) {
        svgr!(<g fill="#ffffff" stroke={TEXT} stroke-width="3"><circle cx="-17" cy="4" r="9"/><circle cx="17" cy="4" r="9"/>
            <circle cx="-17" cy="5" r="3"/><circle cx="17" cy="5" r="3"/></g>)
    } else {
        svgr!(<g fill={TEXT}><circle cx="-16" cy="4" r="5"/><circle cx="16" cy="4" r="5"/></g>)
    };
    let mouth = match mood {
        Mood::Talk(open) if open > 0.04 => {
            svgr!(<ellipse cy="26" rx={9. + 3. * open} ry={3. + 13. * open} fill={TEXT}/>)
        }
        Mood::Shock => svgr!(<ellipse cy="29" rx="7" ry="9" fill={TEXT}/>),
        Mood::Joy => {
            svgr!(<path d="M-15 19Q0 46 15 19Z" fill="#ffffff" stroke={TEXT} stroke-width="4" stroke-linejoin="round"/>)
        }
        _ => {
            svgr!(<path d="M-13 24Q0 32 13 24" fill="none" stroke={TEXT} stroke-width="4" stroke-linecap="round"/>)
        }
    };
    svgr!(<g>
        <circle r="50" fill={skin} stroke={TEXT} stroke-width="4"/>
        <path d="M-50 -4C-52 -62 52 -62 50 -4C30 -14 20 -30 8 -34C-6 -20 -30 -12 -50 -4Z" fill={hair} stroke={TEXT} stroke-width="4" stroke-linejoin="round"/>
        {eyes}{mouth}
    </g>)
}
/// The mark of a finger on a touch screen.
pub fn touch<'a>(x: f32, y: f32, p: f32) -> Svgr<'a> {
    fade(
        p,
        svgr!(<g transform={format!("translate({x} {y}) scale({})", 1.3 - 0.3 * p)}>
            <circle r="38" fill={ACCENT} opacity="0.25"/><circle r="38" fill="none" stroke={ACCENT} stroke-width="5"/></g>),
    )
}
/// Text around a center. `weight` is 500 or 700.
pub fn center<'a>(
    s: impl Into<String>,
    x: f32,
    y: f32,
    size: i32,
    color: &'static str,
    weight: i32,
) -> Svgr<'a> {
    let s: String = s.into();
    svgr!(<text x={x} y={y} text-anchor="middle" font-family="Inter" font-weight={weight} font-size={size} fill={color}>{s}</text>)
}
static TUNNEL: LazyLock<Shader> = LazyLock::new(|| Shader::sksl(include_str!("tunnel.sksl")));
static SETTLE: Runtime = LazyLock::new(|| AnimationRuntime::new(1.5, &Easing::EaseInOut));
/// Drifting squares behind the tunnel, one path for each color.
fn dust<'a>(t: f32) -> Svgr<'a> {
    let colors = [
        "#189fb4", "#00b1c9", "#0077ff", "#054fd8", "#216c79", "#245380", "#253d5f", "#2b2f59",
    ];
    // Repeatable numbers from 0 to 1.
    let hash =
        |i: usize, k: f32| ((i as f32 * 12.9898 + k * 78.233).sin() * 43758.547).rem_euclid(1.);
    let paths: Vec<_> = colors
        .into_iter()
        .enumerate()
        .map(|(k, color)| {
            let mut d = String::new();
            for i in (k..640).step_by(8) {
                let speed = 0.05 * hash(i, 1.) + 0.01;
                let turn = i as f32 + std::f32::consts::FRAC_PI_2;
                let far = i as f32 / 640.;
                let x =
                    (1. + (i as f32).cos() * far + turn.cos() * speed * t).rem_euclid(2.) * 960.;
                let y =
                    (1. + (i as f32).sin() * far + turn.sin() * speed * t).rem_euclid(2.) * 540.;
                let size = hash(i, 2.) * 8. + 1.;
                d += &format!("M{x:.1} {y:.1}h{size:.1}v{size:.1}h-{size:.1}z");
            }
            svgr!(<path d={d} fill={color} opacity="0.5"/>)
        })
        .collect();
    svgr!(<g>{paths}</g>)
}
/// The end: the logo tunnel of the Reatom site, then what to run and where to look.
pub fn finish<'a>(f: &Frame, start: f32, command: &'static str) -> Svgr<'a> {
    let t = f.seconds() - start;
    if t <= 0. {
        return Svgr::empty();
    }
    let open = run(f, start, &MOVE);
    // The tunnel moves aside when the title comes.
    let title = start + 1.5;
    let aside = run(f, title - 0.9, &SETTLE);
    let mut z: Vec<f32> = (0..6)
        .map(|i| (i as f32 * 2. + t + 0.7).rem_euclid(11.5) - 8.5)
        .collect();
    z.sort_by(f32::total_cmp);
    let tunnel = TUNNEL.draw(
        f,
        ShaderUniforms::new()
            .float("uClock", t)
            .float("uMorph", run(f, start - 0.2, &SETTLE))
            .float2("uCenter", mix(960., 1570., aside), 540.)
            .float3("uFar", z[0], z[1], z[2])
            .float3("uNear", z[3], z[4], z[5]),
    );
    // All three lines are necessary: `add` fails in a project without `init`.
    let lines: Vec<_> = [
        ("npm install -D jsrepo", LILAC),
        ("npx jsrepo init https://reusables.reatom.dev", LILAC),
        (command, PAPER),
    ]
    .into_iter()
    .enumerate()
    .map(|(i, (line, color))| {
        let p = show(f, title + 0.3 + 0.12 * i as f32);
        fade(p, mono(line, LEFT + 44., 588. + 68. * i as f32, 42, color))
    })
    .collect();
    let box_in = show(f, title + 0.25);
    svgr!(<g>
        <defs>
            <clipPath id="iris"><circle cx="960" cy="540" r={1. + 1110. * open}/></clipPath>
            <linearGradient id="shade" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stop-color="#151134"/>
                <stop offset="0.66" stop-color="#151134" stop-opacity="0.84"/>
                <stop offset="0.86" stop-color="#151134" stop-opacity="0"/>
            </linearGradient>
        </defs>
        <g clip-path="url(#iris)">
            <rect width="1920" height="1080" fill="#151134"/>
            {dust(t)}
            <image href={tunnel.href()} x="0" y="0" width="1920" height="1080"/>
            <rect width="1920" height="1080" fill="url(#shade)" opacity={aside}/>
        </g>
        <g transform={format!("translate({} {}) scale(0.44)", LEFT, 90.)}>{mark(f, title)}</g>
        {fade(show(f, title), bold("Reatom Reusables", LEFT - 6., 440., 128, PAPER))}
        {fade(box_in, svgr!(<rect x={LEFT} y="516" width="1200" height="238" rx="22" fill="#2f2f4b"/>))}{lines}
        {fade(show(f, title + 0.75), text("reusables.reatom.dev", LEFT, 860., 60, LILAC))}
    </g>)
}
