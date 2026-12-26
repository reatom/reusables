//! A cat steps on Cancel, and the pizza does not come.
use super::*;
use cues::confirm::*;
use ui::*;

#[derive(Debug)]
pub struct Story;

fn pizza<'a>() -> Svgr<'a> {
    svgr!(<g>
        <circle r="150" fill="#d9964a" stroke="#7a4a1c" stroke-width="5"/><circle r="126" fill="#ffd36e"/>
        <g fill="#e8604c" stroke="#a83425" stroke-width="4"><circle cx="-60" cy="-50" r="24"/><circle cx="40" cy="-70" r="24"/><circle cx="70" cy="20" r="24"/><circle cx="-10" cy="20" r="24"/><circle cx="-70" cy="50" r="24"/><circle cx="30" cy="80" r="24"/></g>
        <path d="M-14 -30Q0 -44 14 -30Q0 -16 -14 -30ZM-44 -85Q-30 -99 -16 -85Q-30 -71 -44 -85ZM-34 85Q-20 71 -6 85Q-20 99 -34 85ZM71 -35Q85 -49 99 -35Q85 -21 71 -35Z" fill="#2f7d4b"/>
        <path d="M0 -150V150M-130 -75L130 75M-130 75L130 -75" stroke="#7a4a1c" stroke-width="3" opacity="0.45"/>
    </g>)
}
fn soup<'a>() -> Svgr<'a> {
    svgr!(<g>
        <circle r="150" fill="#ffffff" stroke="#b9bbd6" stroke-width="6"/><circle r="112" fill="#e98b3a" stroke="#a85a1c" stroke-width="4"/>
        <path d="M-60 -10Q-20 -50 20 -14T70 -20" stroke="#fff2d8" stroke-width="12" fill="none" stroke-linecap="round"/>
        <circle cx="-30" cy="40" r="10" fill="#2f7d4b"/><circle cx="30" cy="46" r="8" fill="#2f7d4b"/>
    </g>)
}
fn scaled<'a>(x: f32, y: f32, s: f32, child: Svgr<'a>) -> Svgr<'a> {
    svgr!(<g transform={format!("translate({x} {y}) scale({s})")}>{child}</g>)
}
/// The leg of the cat. It comes from the right side of the picture.
fn paw<'a>(f: &Frame, path: &[(f32, f32, f32)], steps: &[f32]) -> Svgr<'a> {
    let (mut x, mut y) = (path[0].1, path[0].2);
    for (when, kx, ky) in &path[1..] {
        let p = go(f, *when);
        x = mix(x, *kx, p);
        y = mix(y, *ky, p);
    }
    if x > 1850. {
        return Svgr::empty();
    }
    let down: f32 = steps.iter().map(|s| press(f, *s)).sum();
    let stripes: String = (0..12)
        .map(|i| {
            let y = -140 - 95 * i;
            format!("M-52 {y}Q0 {} 52 {y}", y + 30)
        })
        .collect();
    svgr!(<g transform={format!("translate({x} {y}) rotate(82) scale({})", 1. - 0.08 * down)}>
        <path d="M-54 -1300V-20C-74 10 -70 66 -34 74C-10 82 16 82 36 74C70 66 74 10 54 -20V-1300Z" fill="#e9a04e" stroke={TEXT} stroke-width="5"/>
        <path d={stripes} stroke="#b96f22" stroke-width="16" fill="none"/>
        <path d="M-22 40V72M20 40V72" stroke={TEXT} stroke-width="5" stroke-linecap="round"/>
    </g>)
}
/// The state of one order. `ask` is the rest of the question, from 1 to 0.
#[derive(Default)]
struct Order {
    ask: f32,
    canceled: f32,
    served: f32,
    down: f32,
}
fn order<'a>(y: f32, meal: Svgr<'a>, name: &'static str, when: &'static str, o: Order) -> Svgr<'a> {
    let asks = o.ask > 0.;
    let gone = if name == "Pizza" {
        "Pizza canceled"
    } else {
        "Soup canceled"
    };
    let button = svgr!(<g>
        {zoom(580., 89., 1. - 0.07 * o.down, svgr!(<g>
            <rect x="470" y="46" width="220" height="86" rx="18" fill={if asks { RED } else { "#eceef8" }}/>
            {center(if asks { "Sure?" } else { "Cancel" }, 580., 103., 38, if asks { "#ffffff" } else { RED }, 700)}</g>))}
        {if asks { svgr!(<g><rect x="470" y="146" width="220" height="10" rx="5" fill="#e4e5f2"/>
            <rect x="470" y="146" width={(220. * o.ask).max(1.)} height="10" rx="5" fill={RED}/></g>) } else { Svgr::empty() }}
    </g>);
    svgr!(<g transform={Transform::translate(70., y)}>
        {fade(1. - o.canceled, svgr!(<g>
            <rect width="720" height="176" rx="22" fill="#ffffff" stroke={HAIR} stroke-width="2"/>
            {scaled(96., 88., 0.44, meal)}{bold(name, 190., 78., 46, TEXT)}
            {fade(1. - 2. * o.served, svgr!(<g>{text(when, 190., 128., 34, SOFT)}{button}</g>))}
            {fade(2. * o.served - 1., svgr!(<g>{text("On the table", 190., 128., 34, GREEN)}{tick(620., 90., 54., o.served, GREEN)}</g>))}
        </g>))}
        {fade(o.canceled, svgr!(<g>
            <rect width="720" height="176" rx="22" fill="#f7f7fc" stroke="#b9bbd6" stroke-width="3" stroke-dasharray="12 10"/>
            {center(gone, 360., 102., 40, SOFT, 500)}</g>))}
    </g>)
}
fn tablet<'a>(first: Order, second: Order) -> Svgr<'a> {
    svgr!(<g>
        <rect y="14" width="860" height="520" rx="40" fill="#151134" opacity="0.1"/>
        <rect width="860" height="520" rx="40" fill={NIGHT}/><rect x="24" y="24" width="812" height="472" rx="20" fill="#f7f7fc"/>
        {text("Orders", 70., 84., 38, SOFT)}
        {order(110., pizza(), "Pizza", "At 19:30", first)}{order(302., soup(), "Soup", "At 19:50", second)}
    </g>)
}
fn table<'a>(meal: Svgr<'a>, size: f32, p: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<g transform="translate(920 0)">{card(700., 520., "#e9dcc9", "#cdb999")}
        <circle cx="350" cy="260" r="196" fill="#ffffff" stroke="#b9bbd6" stroke-width="4"/><circle cx="350" cy="260" r="156" fill="#fbfbfe" stroke={HAIR} stroke-width="3"/>
        {fade((p * 2.).min(1.), scaled(350., 260. - 70. * (1. - p), size * (1.2 - 0.2 * p), meal))}
        <circle cx="350" cy="260" r="208" fill="none" stroke={color} stroke-width="9" opacity={p.min(1.)}/>
        <path d="M96 150V220M78 150V200Q78 226 96 226T114 200V150M96 220V400M604 400V150Q634 180 630 280H604" stroke="#8c8da8" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g>)
}
fn fault<'a>(f: &Frame) -> Svgr<'a> {
    let first = Order {
        canceled: show(f, PAW + 0.15),
        down: press(f, PAW),
        ..Default::default()
    };
    let second = Order {
        served: show(f, SOUP + 0.2),
        ..Default::default()
    };
    let path = [
        (-9., 1900., 26.),
        (PAW - 0.5, 664., 200.),
        (PAW + 0.6, 1900., 26.),
    ];
    svgr!(<g>{tablet(first, second)}{table(soup(), 0.86, spring(f, SOUP), RED)}{paw(f, &path, &[PAW])}</g>)
}
fn fixed<'a>(f: &Frame) -> Svgr<'a> {
    let t = f.seconds();
    let rest = |start: f32, end: f32| {
        if (start..end).contains(&t) {
            1. - (t - start) / 5.
        } else {
            0.
        }
    };
    let first = Order {
        ask: rest(PAW_2, QUIET),
        served: show(f, PIZZA + 0.2),
        down: press(f, PAW_2),
        ..Default::default()
    };
    let second = Order {
        ask: rest(TAPS[0], TAPS[1]),
        canceled: show(f, TAPS[1] + 0.1),
        down: press(f, TAPS[0]) + press(f, TAPS[1]),
        ..Default::default()
    };
    let path = [
        (0., 1900., 26.),
        (PAW_2 - 0.5, 664., 200.),
        (PAW_2 + 0.5, 1130., 135.),
        (PATS[0] - 0.5, 1330., 235.),
        (PATS[0] + 0.1, 1360., 200.),
        (PATS[1] - 0.5, 1310., 260.),
        (PATS[1] + 0.4, 1900., 160.),
    ];
    let finger: Vec<_> = TAPS
        .iter()
        .map(|at| touch(650., 391., show(f, at - 0.15) * (1. - show(f, at + 0.15))))
        .collect();
    svgr!(<g>{tablet(first, second)}{table(pizza(), 1.02, spring(f, PIZZA), GREEN)}
        {paw(f, &path, &[PAW_2, PATS[0], PATS[1]])}{finger}</g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let mut now = ("Dinner is on its way.", -1., TEXT);
        let mut leave = END + 0.4;
        for next in [
            ("The cat steps on Cancel.", PAW, RED),
            ("No pizza tonight.", SOUP, RED),
            ("Let Cancel ask first.", CODE, TEXT),
            ("The cat is back.", PAW_2 - 0.5, TEXT),
            ("One step only asks.", PAW_2 + 1.25, GREEN),
            ("No answer means no cancel.", QUIET, GREEN),
            ("The second tap is a yes.", TAPS[0], GREEN),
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
        let before = if old > 0. { fault(f) } else { Svgr::empty() };
        let after = if t < CODE { Svgr::empty() } else { fixed(f) };
        let code = code_card(
            f,
            [
                (
                    "const cancel = action(remove).extend(withDoubleCheck())",
                    LINES[0],
                ),
                ("<button onClick={wrap(() => cancel.press(id))}>", LINES[1]),
                (
                    "  {cancel.asking()?.[0] === id ? 'Sure?' : 'Cancel'}",
                    LINES[2],
                ),
            ],
            0,
            &[(1, PAW_2), (2, QUIET), (1, TAPS[0]), (1, TAPS[1])],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withDoubleCheck")}</g>)
    }
}
