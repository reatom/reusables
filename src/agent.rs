//! A browser agent clicks where the button was, and buys the wrong thing.
use super::*;
use cues::agent::*;
use ui::*;

const GOODS: [(&str, &str); 3] = [
    ("Coffee", "#8a5a3c"),
    ("Tea", "#3a9b77"),
    ("Cocoa", "#d9536a"),
];
const ROW: f32 = 124.;

#[derive(Debug)]
pub struct Story;

/// A paper bag in the color of the product.
fn bag<'a>(color: &'static str, s: f32) -> Svgr<'a> {
    svgr!(<g transform={format!("scale({s})")} stroke={TEXT} stroke-width="4" stroke-linejoin="round">
        <path d="M6 20L12 0H60L66 20V88H6Z" fill={color}/><path d="M6 20H66" fill="none"/>
        <rect x="18" y="38" width="36" height="28" rx="4" fill="#fff6e0"/>
    </g>)
}
fn bubble<'a>(words: &'static str, y: f32, w: f32, mine: bool, p: f32) -> Svgr<'a> {
    let (x, fill, ink) = if mine {
        (430. - w, ACCENT, "#ffffff")
    } else {
        (30., "#e4e5f2", TEXT)
    };
    fade(
        p,
        at(
            x,
            y + 18. * (1. - p),
            svgr!(<g><rect width={w} height="74" rx="24" fill={fill}/>{text(words, 26., 49., 34, ink)}</g>),
        ),
    )
}
struct Shop {
    /// 0 to 1 while the banner pushes the goods down.
    banner: f32,
    /// The product in the cart, and how much of it.
    cart: Option<(usize, usize)>,
    /// 0 to 1 while each pack lands in the cart.
    landed: [f32; 2],
    color: &'static str,
}
fn shop<'a>(s: Shop) -> Svgr<'a> {
    let rows: Vec<_> = GOODS
        .into_iter()
        .enumerate()
        .map(|(i, (name, color))| {
            at(40., 98. + ROW * (i as f32 + s.banner), svgr!(<g>
                <rect width="660" height="108" rx="16" fill="#ffffff" stroke={HAIR} stroke-width="3"/>
                {at(26., 13., bag(color, 0.92))}{bold(name, 122., 68., 42, TEXT)}
                <rect x="490" y="19" width="146" height="70" rx="16" fill={ACCENT}/>{bold("Add", 528., 66., 34, "#ffffff")}
            </g>))
        })
        .collect();
    let items: Vec<_> = s.cart.map_or(vec![], |(product, count)| {
        (0..count)
            .map(|i| {
                fade(
                    s.landed[i],
                    at(
                        780. + 118. * i as f32,
                        240. - 40. * (1. - s.landed[i]),
                        bag(GOODS[product].1, 1.35),
                    ),
                )
            })
            .collect()
    });
    let label = s.cart.map_or(Svgr::empty(), |(product, count)| {
        bold(
            format!("{} × {count}", GOODS[product].0),
            776.,
            428.,
            46,
            s.color,
        )
    });
    svgr!(<g>{window(1080., 520., "Shop")}
        <g clip-path="url(#goods)">{rows}
            {fade(s.banner, at(40., 98. - 60. * (1. - s.banner), svgr!(<g><rect width="660" height="108" rx="16" fill={GOLD}/>
                {bold("Free delivery today", 150., 68., 38, TEXT)}</g>)))}</g>
        <path d="M730 73V519" stroke={HAIR} stroke-width="2"/>{text("Cart", 776., 138., 36, SOFT)}
        <path d="M770 364H1040" stroke={HAIR} stroke-width="6" stroke-linecap="round"/>
        {items}{fade(s.landed[0], label)}
    </g>)
}

fn before<'a>(f: &Frame) -> Svgr<'a> {
    let t = f.seconds();
    let count = CLICKS.iter().filter(|c| t >= **c).count();
    // The agent keeps the place from its picture of the page.
    let aim = show(f, AIM) * (1. - show(f, CLICKS[1] + 0.3));
    let y = 98. + ROW + 19.;
    svgr!(<g>
        {window(460., 520., "Browser agent")}
        {bubble("Add two teas", 104., 262., true, show(f, -1.))}
        {bubble("I see the button", 204., 306., false, show(f, AIM))}
        {bubble("Done", 304., 134., false, show(f, CLICKS[1] + 0.5))}
        {at(540., 0., svgr!(<g>
            {shop(Shop { banner: go(f, SHIFT), cart: (count > 0).then_some((0, count)), landed: CLICKS.map(|c| show(f, c)), color: RED })}
            <rect x="518" y={y - 12.} width="170" height="94" rx="20" fill="none" stroke={ACCENT} stroke-width="6" stroke-dasharray="16 10" opacity={aim}/>
            {cursor(f, &[(-9., 760., 470.), (AIM, 606., y + 40.)], &CLICKS)}
        </g>))}
    </g>)
}
fn after<'a>(f: &Frame) -> Svgr<'a> {
    let t = f.seconds();
    let label = "add-to-cart { item: 'tea', count: 2 }";
    let p = go(f, SEND + 0.55);
    let out = show(f, DONE - 0.1);
    let call = fade(
        show(f, SEND) * (1. - out),
        at(
            mix(30., 850., p),
            mix(306., 268., p),
            svgr!(<g>
            <rect width="742" height="82" rx="41" fill={GREEN}/>{mono(label, 38., 52., 30, "#ffffff")}</g>),
        ),
    );
    let cart = (t >= DONE).then_some((1, 2));
    svgr!(<g>
        {window(460., 520., "Browser agent")}
        {bubble("Add two teas", 104., 262., true, show(f, ASK))}
        {bubble("I call your action", 204., 326., false, show(f, SEND - 0.4))}
        {bubble("Done", 304., 134., false, show(f, DONE + 0.3))}
        {fade(show(f, CODE + 0.3), text("WebMCP is a draft browser API", 32., 484., 27, SOFT))}
        {at(540., 0., shop(Shop { banner: go(f, SHIFT_2), cart, landed: [show(f, DONE), show(f, DONE + 0.1)], color: GREEN }))}
        {call}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < SHIFT {
            caption(f, ctx, &[("An agent aims at Tea.", -1., TEXT)], SHIFT)
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[
                    ("The page moves.", SHIFT, TEXT),
                    ("It buys coffee.", CLICKS[1] + 0.1, RED),
                ],
                CODE,
            )
        } else if t < SEND {
            caption(f, ctx, &[("Give the agent your action.", CODE, TEXT)], SEND)
        } else {
            caption(
                f,
                ctx,
                &[
                    ("A call, not a click.", SEND, TEXT),
                    ("It buys tea.", DONE, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let first = if old > 0. { before(f) } else { Svgr::empty() };
        let second = if t < CODE { Svgr::empty() } else { after(f) };
        let code = snippet(
            f,
            [
                "const addToCart = action(addItem, 'add-to-cart')",
                "  .extend(withMCP({ description, inputSchema }))",
                "addToCart.registerMCP()",
            ],
            EXTEND,
            CALL,
            &[],
        );
        svgr!(<g><defs><clipPath id="goods"><rect x="2" y="73" width="726" height="445" rx="20"/></clipPath></defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{second}{fade(old, first)}</g>))}
            {finish(f, END, "npx jsrepo add withMCP")}</g>)
    }
}
